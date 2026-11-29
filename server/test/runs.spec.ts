import { WorkflowEngine } from '../src/engine/workflow-engine.js';
import { InMemoryHandledEventsRepository } from '../src/hooks/in-memory-handled-events.repository.js';
import { HookScheduler } from '../src/hooks/hook-scheduler.js';
import { NodeRegistry } from '../src/nodes/node-registry.js';
import type { Occurrence, Service } from '../src/nodes/node-type.js';
import { InMemoryRunsRepository } from '../src/runs/in-memory-runs.repository.js';
import type { WorkflowDefinition } from '../src/workflows/definition/workflow-definition.js';
import { InMemoryWorkflowsRepository } from '../src/workflows/in-memory-workflows.repository.js';

const NOW = new Date('2026-11-30T09:00:00.000Z');
const EVENT: Occurrence = { id: 'event-1', values: { subject: 'Invoice' } };

let reactionError: string | undefined;

const fakeServices: Service[] = [
  {
    id: 'fake',
    name: 'Fake',
    description: 'Fake service for tests',
    nodeTypes: [
      {
        id: 'fake.trigger',
        kind: 'trigger',
        description: 'Fires one event',
        parameters: {},
        publishes: ['subject'],
        validateParameters: () => [],
        execute: () => Promise.resolve([EVENT]),
      },
      {
        id: 'fake.react',
        kind: 'reaction',
        description: 'Does something',
        parameters: { text: { description: 'Any text', required: true } },
        publishes: ['done'],
        validateParameters: () => [],
        execute: async () => {
          if (reactionError) throw new Error(reactionError);
          return { done: 'yes' };
        },
      },
    ],
  },
];

const registry = new NodeRegistry(fakeServices);
const engine = new WorkflowEngine(registry);

function workflow(): WorkflowDefinition {
  return {
    trigger: { id: 'trigger', type: 'fake.trigger', params: {} },
    steps: [
      {
        id: 'step',
        type: 'fake.react',
        params: { text: '{{ trigger.subject }}' },
      },
    ],
  };
}

async function runOnce() {
  const runsRepo = new InMemoryRunsRepository();
  const workflowsRepo = new InMemoryWorkflowsRepository();
  const saved = await workflowsRepo.createWorkflow({
    ownerId: 'ana',
    name: 'Test workflow',
    definition: workflow(),
  });
  const scheduler = new HookScheduler(
    workflowsRepo,
    new InMemoryHandledEventsRepository(),
    runsRepo,
    registry,
    engine,
  );
  await scheduler.checkAllWorkflows(NOW);
  await new Promise((resolve) => setImmediate(resolve));
  return { runs: await runsRepo.listRunsOfWorkflow(saved.id), workflowId: saved.id };
}

beforeEach(() => {
  reactionError = undefined;
});

describe('run records', () => {
  it('saves one run after the scheduler fires the workflow', async () => {
    const { runs } = await runOnce();

    expect(runs).toHaveLength(1);
  });

  it('saves the workflowId, startedAt, finishedAt and outcome', async () => {
    const { runs, workflowId } = await runOnce();
    const [run] = runs;

    expect(run.workflowId).toBe(workflowId);
    expect(run.startedAt).toEqual(NOW);
    expect(run.finishedAt).toBeInstanceOf(Date);
    expect(run.outcome).toBe('succeeded');
  });

  it('saves the trigger node and the reaction node', async () => {
    const { runs } = await runOnce();
    const [run] = runs;

    expect(run.nodes).toHaveLength(2);
    expect(run.nodes[0].nodeId).toBe('trigger');
    expect(run.nodes[0].output).toEqual({ subject: 'Invoice' });
    expect(run.nodes[1].nodeId).toBe('step');
    expect(run.nodes[1].input).toEqual({ text: 'Invoice' });
    expect(run.nodes[1].output).toEqual({ done: 'yes' });
  });

  it('saves a failed run when a reaction throws', async () => {
    reactionError = 'Service is down';
    const { runs } = await runOnce();
    const [run] = runs;

    expect(run.outcome).toBe('failed');
    expect(run.nodes[1].error).toBe('Service is down');
  });

  it('assigns each run a unique id', async () => {
    const runsRepo = new InMemoryRunsRepository();
    const workflowsRepo = new InMemoryWorkflowsRepository();
    const saved = await workflowsRepo.createWorkflow({
      ownerId: 'ana',
      name: 'Test workflow',
      definition: workflow(),
    });
    const handledEvents = new InMemoryHandledEventsRepository();
    const scheduler = new HookScheduler(
      workflowsRepo,
      handledEvents,
      runsRepo,
      registry,
      engine,
    );

    // Two different events fire two runs
    vi.spyOn(fakeServices[0]!.nodeTypes[0]!, 'execute')
      .mockResolvedValueOnce([EVENT])
      .mockResolvedValueOnce([{ id: 'event-2', values: { subject: 'Hello' } }]);

    await scheduler.checkAllWorkflows(NOW);
    await new Promise((resolve) => setImmediate(resolve));
    await scheduler.checkAllWorkflows(new Date(NOW.getTime() + 30_000));
    await new Promise((resolve) => setImmediate(resolve));

    const runs = await runsRepo.listRunsOfWorkflow(saved.id);
    expect(runs).toHaveLength(2);
    expect(runs[0].id).not.toBe(runs[1].id);
  });
});
