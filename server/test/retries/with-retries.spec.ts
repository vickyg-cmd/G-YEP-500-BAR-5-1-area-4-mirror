import { Logger } from '@nestjs/common';
import { WorkflowEngine } from '../../src/engine/workflow-engine.js';
import { NodeRegistry } from '../../src/nodes/node-registry.js';
import type {
  NodeContext,
  ReactionType,
  Service,
  TriggerType,
} from '../../src/nodes/node-type.js';
import type { RetryPolicy } from '../../src/retries/retry-policy.js';
import { withRetries } from '../../src/retries/with-retries.js';

const POLICY: RetryPolicy = { maxAttempts: 3, firstDelayInSeconds: 1 };
const CONTEXT: NodeContext = { userId: 'user-1', now: new Date() };

let attempts: number;
let failuresBeforeSuccess: number;
let waits: number[];

function recordWait(seconds: number): Promise<void> {
  waits.push(seconds);
  return Promise.resolve();
}

const flakyReaction: ReactionType = {
  id: 'fake.create_task',
  kind: 'reaction',
  description: 'Fails a few times, then works',
  parameters: { content: { description: 'Any text', required: true } },
  publishes: ['task_id'],
  validateParameters: () => [],
  execute: () => {
    attempts++;
    if (attempts <= failuresBeforeSuccess) {
      return Promise.reject(new Error('The service is down'));
    }
    return Promise.resolve({ task_id: 'task-1' });
  },
};

const newMailAction: TriggerType = {
  id: 'fake.new_mail',
  kind: 'trigger',
  description: 'A new mail',
  parameters: {},
  publishes: ['subject'],
  validateParameters: () => [],
  execute: () => Promise.resolve([]),
};

const fakeService: Service = {
  id: 'fake',
  name: 'Fake',
  description: 'A fake service',
  nodeTypes: [newMailAction, flakyReaction],
};

function retryingReaction(): ReactionType {
  const [service] = withRetries([fakeService], POLICY, recordWait);
  return service!.nodeTypes.find(
    (nodeType): nodeType is ReactionType => nodeType.kind === 'reaction',
  )!;
}

beforeEach(() => {
  attempts = 0;
  failuresBeforeSuccess = 0;
  waits = [];
});

describe('withRetries', () => {
  it('retries a REAction that fails twice, with growing delays, then answers its values', async () => {
    failuresBeforeSuccess = 2;

    const values = await retryingReaction().execute(
      { content: 'A task' },
      CONTEXT,
    );

    expect(values).toEqual({ task_id: 'task-1' });
    expect(attempts).toBe(3);
    expect(waits).toEqual([1, 2]);
  });

  it('does not wait when the first attempt works', async () => {
    const values = await retryingReaction().execute(
      { content: 'A task' },
      CONTEXT,
    );

    expect(values).toEqual({ task_id: 'task-1' });
    expect(attempts).toBe(1);
    expect(waits).toEqual([]);
  });

  it('gives up after the last attempt and says how many it made', async () => {
    failuresBeforeSuccess = 10;

    const failedCall = retryingReaction().execute(
      { content: 'A task' },
      CONTEXT,
    );

    await expect(failedCall).rejects.toThrow(
      'failed after 3 attempts: The service is down',
    );
    expect(attempts).toBe(3);
    expect(waits).toEqual([1, 2]);
  });

  it('writes every failed attempt in the log, the last one too', async () => {
    failuresBeforeSuccess = 10;
    const logWarning = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);

    await retryingReaction()
      .execute({ content: 'A task' }, CONTEXT)
      .catch(() => undefined);

    expect(logWarning.mock.calls.map(([message]) => message)).toEqual([
      'fake.create_task: attempt 1 of 3 failed: The service is down. Next attempt in 1 s',
      'fake.create_task: attempt 2 of 3 failed: The service is down. Next attempt in 2 s',
      'fake.create_task: attempt 3 of 3 failed: The service is down. No attempt left',
    ]);
    logWarning.mockRestore();
  });

  it('leaves the Actions as they are', () => {
    const [service] = withRetries([fakeService], POLICY, recordWait);

    expect(service!.nodeTypes[0]).toBe(newMailAction);
  });

  it('keeps the id, parameters and published keys of each node type', () => {
    const reaction = retryingReaction();

    expect(reaction).toMatchObject({
      id: 'fake.create_task',
      kind: 'reaction',
      publishes: ['task_id'],
    });
  });
});

describe('a workflow run with retries', () => {
  const engine = new WorkflowEngine(
    new NodeRegistry(withRetries([fakeService], POLICY, recordWait)),
  );
  const workflow = {
    trigger: { id: 'trigger', type: 'fake.new_mail', params: {} },
    steps: [
      {
        id: 'create_task',
        type: 'fake.create_task',
        params: { content: 'Answer the mail' },
      },
    ],
  };

  it('succeeds when a REAction fails twice then works', async () => {
    failuresBeforeSuccess = 2;

    const result = await engine.run(workflow, { subject: 'Invoice' }, CONTEXT);

    expect(result.outcome).toBe('succeeded');
    expect(result.nodes[1]).toMatchObject({ output: { task_id: 'task-1' } });
  });

  it('fails with the number of attempts in the run record when every attempt fails', async () => {
    failuresBeforeSuccess = 10;

    const result = await engine.run(workflow, { subject: 'Invoice' }, CONTEXT);

    expect(result.outcome).toBe('failed');
    expect(result.nodes[1]).toMatchObject({
      error: 'failed after 3 attempts: The service is down',
    });
  });
});
