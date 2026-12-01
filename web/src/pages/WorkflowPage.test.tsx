import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Catalogue } from '../catalogue/catalogue.ts';
import {
  answerRoute,
  installFakeServer,
  renderApp,
  VALID_SESSION,
} from '../testing/render-app.tsx';
import { english } from '../translations/english.ts';
import type { Run, Workflow, WorkflowSummary } from '../workflows/workflow-types.ts';

installFakeServer();

const texts = english.workflowPage;

const WORKFLOW: WorkflowSummary = {
  id: '6f1c1f43-6c55-4a5d-9a43-2c1c7f8d0a01',
  name: 'Every 5 minutes',
  enabled: true,
  createdAt: '2026-11-29T10:00:00.000Z',
  updatedAt: '2026-11-29T10:00:00.000Z',
};
const ADDRESS = `/workflows/${WORKFLOW.id}`;

const WORKFLOW_WITH_DEFINITION: Workflow = {
  ...WORKFLOW,
  definition: {
    trigger: { id: 'trigger', type: 'timer.every_minutes', params: { minutes: '5' } },
    steps: [],
    condition: {
      left: 'trigger.weekday',
      operator: 'contains',
      right: 'day',
      then: [{ id: 'reaction_1', type: 'todoist.create_task', params: { content: 'Plan' } }],
      else: [],
    },
  },
};

const CATALOGUE: Catalogue = {
  version: 1,
  services: [
    {
      id: 'timer',
      name: 'Timer',
      description: 'A timer',
      actions: [
        { id: 'timer.every_minutes', description: 'Every N minutes', parameters: [], publishes: [] },
      ],
      reactions: [],
    },
    {
      id: 'todoist',
      name: 'Todoist',
      description: 'A to-do list',
      actions: [],
      reactions: [
        { id: 'todoist.create_task', description: 'Create a task', parameters: [], publishes: [] },
      ],
    },
  ],
};

const SUCCEEDED: Run = {
  id: 'run-2',
  workflowId: WORKFLOW.id,
  startedAt: '2026-11-29T10:05:00.000Z',
  finishedAt: '2026-11-29T10:05:01.000Z',
  outcome: 'succeeded',
  nodes: [
    { nodeId: 'every_5_minutes', input: {}, output: { weekday: 'Sunday' } },
    {
      nodeId: 'create_task',
      input: { content: 'Check the logs on Sunday' },
      output: { task_id: '8123' },
    },
  ],
  condition: { result: true },
};
const FAILED: Run = {
  id: 'run-1',
  workflowId: WORKFLOW.id,
  startedAt: '2026-11-29T10:00:00.000Z',
  finishedAt: '2026-11-29T10:00:01.000Z',
  outcome: 'failed',
  nodes: [
    {
      nodeId: 'create_task',
      input: { content: 'Check the logs' },
      output: {},
      error: 'Todoist answered 401',
    },
  ],
};

function openWorkflow(runs: Run[], workflow: Workflow = WORKFLOW) {
  answerRoute(`GET ${ADDRESS}`, 200, workflow);
  answerRoute(`GET ${ADDRESS}/runs`, 200, runs);
  renderApp(ADDRESS, { session: VALID_SESSION });
}

async function findRun(outcome: string) {
  const badge = await screen.findByText(outcome, { exact: false });
  const run = badge.closest('details')!;
  if (!run.open) {
    await userEvent.setup().click(badge);
  }
  return run;
}

async function findRunItems() {
  const list = await screen.findByRole('list', { name: texts.runsTitle });
  return within(list)
    .getAllByRole('listitem')
    .filter((item) => item.parentElement === list);
}

describe('the page of one workflow', () => {
  it('is titled with the workflow name and shows its state', async () => {
    openWorkflow([]);

    expect(
      await screen.findByRole('heading', { level: 1, name: WORKFLOW.name }),
    ).toBeInTheDocument();
    expect(screen.getByText(english.workflows.enabled)).toBeInTheDocument();
    expect(await screen.findByText(texts.noRuns)).toBeInTheDocument();
  });

  it('lists the runs, most recent first, with their outcome', async () => {
    openWorkflow([SUCCEEDED, FAILED]);

    const runs = await findRunItems();
    expect(runs.map((run) => run.textContent)).toEqual([
      expect.stringContaining(texts.outcome.succeeded),
      expect.stringContaining(texts.outcome.failed),
    ]);
    expect(runs[0]!.querySelector('time')).toHaveAttribute('datetime', SUCCEEDED.startedAt);
  });

  it('opens the most recent run and keeps the others closed', async () => {
    openWorkflow([SUCCEEDED, FAILED]);

    const [newest, older] = await findRunItems();
    expect(newest!.querySelector('details')).toHaveAttribute('open');
    expect(older!.querySelector('details')).not.toHaveAttribute('open');
  });

  it('shows what each node received and produced in a run, with readable names', async () => {
    openWorkflow([SUCCEEDED]);

    const run = await findRun(texts.outcome.succeeded);

    const createTask = within(run).getByRole('region', { name: 'create_task' });
    const received = within(createTask).getByRole('region', { name: texts.received });
    const produced = within(createTask).getByRole('region', { name: texts.produced });
    expect(received).toHaveTextContent('ContentCheck the logs on Sunday');
    expect(produced).toHaveTextContent('Task ID8123');
    expect(run).toHaveTextContent(texts.conditionTrue);
  });

  it('shows why a run failed', async () => {
    openWorkflow([FAILED]);

    const run = await findRun(texts.outcome.failed);

    expect(run).toHaveTextContent('Todoist answered 401');
    expect(within(run).getByRole('region', { name: texts.produced })).toHaveTextContent(
      texts.nothing,
    );
  });

  it('sums up the runs: how many, how many succeeded and how long they took', async () => {
    openWorkflow([SUCCEEDED, FAILED]);

    const stats = await screen.findByRole('region', { name: texts.statsTitle });
    expect(stats).toHaveTextContent(`${texts.totalRuns}2`);
    expect(stats).toHaveTextContent(`${texts.successRate}50 %`);
    expect(stats).toHaveTextContent(`${texts.averageDuration}1.0 s`);
    expect(stats).toHaveTextContent(texts.failedRuns(1));
  });

  it('draws how the workflow works, with the names of the catalogue', async () => {
    answerRoute('GET /about.json', 200, CATALOGUE);
    openWorkflow([], WORKFLOW_WITH_DEFINITION);

    const flow = await screen.findByRole('region', { name: texts.flowTitle });
    expect(flow).toHaveTextContent('TimerEvery N minutes');
    expect(flow).toHaveTextContent('Weekday contains "day"');
    expect(flow).toHaveTextContent('TodoistCreate a task');
  });

  it('names each step of a run as the catalogue does, and puts the condition before its branch', async () => {
    answerRoute('GET /about.json', 200, CATALOGUE);
    const run: Run = {
      ...SUCCEEDED,
      nodes: [
        { nodeId: 'trigger', input: { minutes: '5' }, output: { weekday: 'Tuesday' } },
        {
          nodeId: 'reaction_1',
          input: { content: 'Plan' },
          output: { url: 'https://app.todoist.com/app/task/8123' },
        },
      ],
    };
    openWorkflow([run], WORKFLOW_WITH_DEFINITION);

    const shown = await findRun(texts.outcome.succeeded);
    const steps = within(shown).getAllByRole('listitem');
    expect(steps.map((step) => step.textContent)).toEqual([
      expect.stringContaining('Every N minutes'),
      expect.stringContaining(texts.conditionTrue),
      expect.stringContaining('Create a task'),
    ]);
    expect(within(shown).getByRole('link', { name: /app\.todoist\.com/ })).toHaveAttribute(
      'href',
      'https://app.todoist.com/app/task/8123',
    );
  });

  it('can be disabled from its page', async () => {
    openWorkflow([]);
    answerRoute(`PATCH ${ADDRESS}`, 200, { ...WORKFLOW, enabled: false });

    await userEvent
      .setup()
      .click(await screen.findByRole('button', { name: english.workflows.disable }));

    expect(await screen.findByText(english.workflows.disabled)).toBeInTheDocument();
  });

  it.each([
    ['another user\'s workflow, or one that does not exist', 404],
    ['an id that is not a UUID', 400],
  ])('says "not found" for %s', async (_case, status) => {
    answerRoute(`GET ${ADDRESS}`, status, { statusCode: status, message: 'Workflow not found' });
    answerRoute(`GET ${ADDRESS}/runs`, status, { statusCode: status, message: 'Workflow not found' });
    renderApp(ADDRESS, { session: VALID_SESSION });

    expect(
      await screen.findByRole('heading', { level: 1, name: texts.notFoundTitle }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: texts.backToList }),
    ).toHaveAttribute('href', '/workflows');
  });
});
