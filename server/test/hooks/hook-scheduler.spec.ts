import { WorkflowEngine } from '../../src/engine/workflow-engine.js';
import type { HandledEventsRepository } from '../../src/hooks/handled-events.repository.js';
import { HookScheduler } from '../../src/hooks/hook-scheduler.js';
import type { HookSettings } from '../../src/hooks/hook-settings.js';
import { InMemoryHandledEventsRepository } from '../../src/hooks/in-memory-handled-events.repository.js';
import { NodeRegistry } from '../../src/nodes/node-registry.js';
import type { Occurrence, Service } from '../../src/nodes/node-type.js';
import { InMemoryRunsRepository } from '../../src/runs/in-memory-runs.repository.js';
import type { WorkflowDefinition } from '../../src/workflows/definition/workflow-definition.js';
import { InMemoryWorkflowsRepository } from '../../src/workflows/in-memory-workflows.repository.js';

const NOW = new Date('2026-11-30T09:00:00.000Z');
const NEW_MAIL: Occurrence = { id: 'mail-1', values: { subject: 'Invoice' } };
const OTHER_MAIL: Occurrence = { id: 'mail-2', values: { subject: 'Hello' } };

let eventsFoundByTheAction: Occurrence[];
let runsNeverFinish: boolean;
let serviceIsDown: boolean;
let startedRuns: string[];

const fakeServices: Service[] = [
  {
    id: 'fake',
    name: 'Fake',
    description: 'A fake service',
    nodeTypes: [
      {
        id: 'fake.new_mail',
        kind: 'trigger',
        description: 'A new mail',
        parameters: {},
        publishes: ['subject'],
        validateParameters: () => [],
        execute: () => Promise.resolve(eventsFoundByTheAction),
      },
      {
        id: 'fake.new_file',
        kind: 'trigger',
        description: 'A new file, in a service that lists all of them',
        skipsOlderEvents: true,
        parameters: {},
        publishes: ['subject'],
        validateParameters: () => [],
        execute: () =>
          serviceIsDown
            ? Promise.reject(new Error('The service is down'))
            : Promise.resolve(eventsFoundByTheAction),
      },
      {
        id: 'fake.broken_action',
        kind: 'trigger',
        description: 'An Action whose service is down',
        parameters: {},
        publishes: ['subject'],
        validateParameters: () => [],
        execute: () => Promise.reject(new Error('The service is down')),
      },
      {
        id: 'fake.silent_action',
        kind: 'trigger',
        description: 'An Action whose service never answers',
        parameters: {},
        publishes: ['subject'],
        validateParameters: () => [],
        execute: () => new Promise(() => {}),
      },
      {
        id: 'fake.remember',
        kind: 'reaction',
        description: 'Remembers the text it receives',
        parameters: { text: { description: 'Any text', required: true } },
        publishes: [],
        validateParameters: () => [],
        execute: async ({ text }) => {
          startedRuns.push(text!);
          if (runsNeverFinish) {
            await new Promise(() => {});
          }
          return {};
        },
      },
    ],
  },
];

const registry = new NodeRegistry(fakeServices);
const engine = new WorkflowEngine(registry);
let workflows: InMemoryWorkflowsRepository;

function workflowStartedBy(actionType: string): WorkflowDefinition {
  return {
    trigger: { id: 'trigger', type: actionType, params: {} },
    steps: [
      {
        id: 'remember_subject',
        type: 'fake.remember',
        params: { text: '{{ trigger.subject }}' },
      },
    ],
  };
}

function saveWorkflow(ownerId: string, actionType = 'fake.new_mail') {
  return workflows.createWorkflow({
    ownerId,
    name: 'Remember new mails',
    definition: workflowStartedBy(actionType),
  });
}

function startServer(
  handledEvents: HandledEventsRepository,
  runs = new InMemoryRunsRepository(),
): HookScheduler {
  return new HookScheduler(workflows, handledEvents, runs, registry, engine);
}

function waitForStartedRuns() {
  return new Promise((resolve) => setImmediate(resolve));
}

async function check(scheduler: HookScheduler) {
  await scheduler.checkAllWorkflows(NOW);
  await waitForStartedRuns();
}

beforeEach(() => {
  workflows = new InMemoryWorkflowsRepository();
  eventsFoundByTheAction = [NEW_MAIL];
  runsNeverFinish = false;
  serviceIsDown = false;
  startedRuns = [];
});

describe('an Action that lists what exists', () => {
  const fileFrom = (id: string, minutesAfterNow: number): Occurrence => ({
    id,
    happenedAt: new Date(Date.now() + minutesAfterNow * 60_000),
    values: { subject: id },
  });

  it('starts nothing for what was there before the workflow', async () => {
    await saveWorkflow('ana', 'fake.new_file');
    const scheduler = startServer(new InMemoryHandledEventsRepository());
    const old = fileFrom('old', -60);
    eventsFoundByTheAction = [old, fileFrom('just added', 1)];

    await check(scheduler);
    expect(startedRuns).toEqual(['just added']);

    // Even if it changes later: it is not a new file.
    eventsFoundByTheAction = [fileFrom('old', 5), fileFrom('moved here', -60)];
    await check(scheduler);
    expect(startedRuns).toEqual(['just added', 'moved here']);
  });

  it('starts for the first file of an empty folder', async () => {
    await saveWorkflow('ana', 'fake.new_file');
    const scheduler = startServer(new InMemoryHandledEventsRepository());
    eventsFoundByTheAction = [];
    await check(scheduler);

    eventsFoundByTheAction = [fileFrom('first', -60)];
    await check(scheduler);

    expect(startedRuns).toEqual(['first']);
  });

  it('does not count a failed check as the first one', async () => {
    await saveWorkflow('ana', 'fake.new_file');
    const scheduler = startServer(new InMemoryHandledEventsRepository());
    serviceIsDown = true;
    await check(scheduler);

    serviceIsDown = false;
    eventsFoundByTheAction = [fileFrom('old', -60)];
    await check(scheduler);

    expect(startedRuns).toEqual([]);
  });
});

describe('the hook scheduler', () => {
  it('starts the workflow for a new event, with the values of the event', async () => {
    await saveWorkflow('ana');
    const scheduler = startServer(new InMemoryHandledEventsRepository());

    await check(scheduler);

    expect(startedRuns).toEqual(['Invoice']);
  });

  it('does not start the same event again at the next check', async () => {
    await saveWorkflow('ana');
    const scheduler = startServer(new InMemoryHandledEventsRepository());

    await check(scheduler);
    await check(scheduler);

    expect(startedRuns).toEqual(['Invoice']);
  });

  it('starts the workflow again for a different event', async () => {
    await saveWorkflow('ana');
    const scheduler = startServer(new InMemoryHandledEventsRepository());

    await check(scheduler);
    eventsFoundByTheAction = [NEW_MAIL, OTHER_MAIL];
    await check(scheduler);

    expect(startedRuns).toEqual(['Invoice', 'Hello']);
  });

  it('checks the enabled workflows of every user, and skips disabled ones', async () => {
    await saveWorkflow('ana');
    await saveWorkflow('bob');
    const disabledWorkflow = await saveWorkflow('carl');
    await workflows.setWorkflowEnabled('carl', disabledWorkflow.id, false);
    const scheduler = startServer(new InMemoryHandledEventsRepository());

    await check(scheduler);

    expect(startedRuns).toEqual(['Invoice', 'Invoice']);
  });

  it('keeps checking the other workflows when one Action fails', async () => {
    await saveWorkflow('ana', 'fake.broken_action');
    await saveWorkflow('bob');
    const scheduler = startServer(new InMemoryHandledEventsRepository());

    await check(scheduler);

    expect(startedRuns).toEqual(['Invoice']);
  });
});

describe('a restart of the server', () => {
  it('does not start an event again when the server stops in the middle of its run', async () => {
    await saveWorkflow('ana');
    runsNeverFinish = true;
    const storedHandledEvents = new InMemoryHandledEventsRepository();

    await check(startServer(storedHandledEvents));
    await check(startServer(storedHandledEvents));

    expect(startedRuns).toEqual(['Invoice']);
  });

  it('starts the same event twice if the handled events are not kept across the restart', async () => {
    await saveWorkflow('ana');
    runsNeverFinish = true;

    await check(startServer(new InMemoryHandledEventsRepository()));
    await check(startServer(new InMemoryHandledEventsRepository()));

    expect(startedRuns).toEqual(['Invoice', 'Invoice']);
  });

  it('starts an event once when two servers check at the same moment', async () => {
    await saveWorkflow('ana');
    const sharedHandledEvents = new InMemoryHandledEventsRepository();

    await Promise.all([
      check(startServer(sharedHandledEvents)),
      check(startServer(sharedHandledEvents)),
    ]);

    expect(startedRuns).toEqual(['Invoice']);
  });
});

describe('a failure during a check', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps the server running when the workflows cannot be listed', async () => {
    vi.spyOn(workflows, 'listEnabledWorkflows').mockRejectedValueOnce(
      new Error('The database is down'),
    );
    const scheduler = startServer(new InMemoryHandledEventsRepository());

    await expect(scheduler.checkAllWorkflows(NOW)).resolves.toBeUndefined();
  });

  it('still starts the other workflows when one cannot be recorded', async () => {
    await saveWorkflow('ana');
    await saveWorkflow('bob');
    const handledEvents = new InMemoryHandledEventsRepository();
    vi.spyOn(handledEvents, 'recordIfNew').mockRejectedValueOnce(
      new Error('The database is down'),
    );

    await check(startServer(handledEvents));

    expect(startedRuns).toEqual(['Invoice']);
  });

  it('keeps the server running when saving the initial run record fails', async () => {
    await saveWorkflow('ana');
    const runs = new InMemoryRunsRepository();
    vi.spyOn(runs, 'saveRun').mockRejectedValueOnce(
      new Error('The database is down'),
    );

    await expect(
      check(startServer(new InMemoryHandledEventsRepository(), runs)),
    ).resolves.toBeUndefined();
  });

  it('gives up on an Action that does not answer within the configured timeout, and checks the next workflows', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await saveWorkflow('ana', 'fake.silent_action');
    await saveWorkflow('bob');
    const settings: HookSettings = {
      checkIntervalInSeconds: 30,
      actionTimeoutInSeconds: 2,
    };
    const scheduler = new HookScheduler(
      workflows,
      new InMemoryHandledEventsRepository(),
      new InMemoryRunsRepository(),
      registry,
      engine,
      settings,
    );

    const checking = scheduler.checkAllWorkflows(NOW);
    await vi.advanceTimersByTimeAsync(1999);
    expect(startedRuns).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    await checking;
    await waitForStartedRuns();

    expect(startedRuns).toEqual(['Invoice']);
  });
});
