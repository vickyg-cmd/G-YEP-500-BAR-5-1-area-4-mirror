import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  answerRoute,
  installFakeServer,
  renderApp,
  VALID_SESSION,
} from '../testing/render-app.tsx';
import { english } from '../translations/english.ts';
import type { Run, WorkflowSummary } from '../workflows/workflow-types.ts';

installFakeServer();

const WORKFLOW: WorkflowSummary = {
  id: '6f1c1f43-6c55-4a5d-9a43-2c1c7f8d0a01',
  name: 'Every 5 minutes',
  enabled: true,
  createdAt: '2026-11-29T10:00:00.000Z',
  updatedAt: '2026-11-29T10:00:00.000Z',
};
const ADDRESS = `/workflows/${WORKFLOW.id}`;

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

function openWorkflow(runs: Run[]) {
  answerRoute(`GET ${ADDRESS}`, 200, WORKFLOW);
  answerRoute(`GET ${ADDRESS}/runs`, 200, runs);
  renderApp(ADDRESS, { session: VALID_SESSION });
}

/** The panel of the step shown for the chosen run. */
async function openRun(outcome: string) {
  const runs = await screen.findByRole('list', { name: english.workflowPage.runsTitle });
  await userEvent.setup().click(within(runs).getByRole('button', { name: new RegExp(outcome) }));
  return runs.parentElement!;
}

describe('the page of one workflow', () => {
  it('is titled with the workflow name and shows its state', async () => {
    openWorkflow([]);

    expect(
      await screen.findByRole('heading', { level: 1, name: WORKFLOW.name }),
    ).toBeInTheDocument();
    expect(screen.getByText(english.workflows.enabled)).toBeInTheDocument();
    expect(await screen.findByText(english.workflowPage.noRuns)).toBeInTheDocument();
  });

  it('lists the runs, most recent first, with their outcome', async () => {
    openWorkflow([SUCCEEDED, FAILED]);

    const runs = within(
      await screen.findByRole('list', { name: english.workflowPage.runsTitle }),
    ).getAllByRole('listitem');
    expect(runs.map((run) => run.textContent)).toEqual([
      expect.stringContaining(english.workflowPage.outcome.succeeded),
      expect.stringContaining(english.workflowPage.outcome.failed),
    ]);
    expect(runs[0]!.querySelector('time')).toHaveAttribute('datetime', SUCCEEDED.startedAt);
  });

  it('shows what each node received and produced in a run', async () => {
    openWorkflow([SUCCEEDED]);

    const run = await openRun(english.workflowPage.outcome.succeeded);

    await userEvent.setup().click(within(run).getByRole('button', { name: /create_task/ }));
    const createTask = within(run).getByRole('region', { name: 'create_task' });
    const received = within(createTask).getByRole('table', {
      name: english.workflowPage.received,
    });
    const produced = within(createTask).getByRole('table', {
      name: english.workflowPage.produced,
    });
    expect(within(received).getByRole('row', { name: 'Content Check the logs on Sunday' })).toBeInTheDocument();
    expect(within(produced).getByRole('row', { name: 'Task ID 8123' })).toBeInTheDocument();
    expect(run).toHaveTextContent(english.workflowPage.conditionTrue);
  });

  it('shows why a run failed', async () => {
    openWorkflow([FAILED]);

    const run = await openRun(english.workflowPage.outcome.failed);

    expect(run).toHaveTextContent('Todoist answered 401');
    expect(
      within(run).getByRole('table', { name: english.workflowPage.produced }),
    ).toHaveTextContent(english.workflowPage.nothing);
  });

  it('sums up the runs above the list', async () => {
    openWorkflow([SUCCEEDED, FAILED]);

    const stats = await screen.findByRole('region', { name: english.workflowPage.statsTitle });
    expect(stats).toHaveTextContent(`${english.workflowPage.totalRuns}2`);
    expect(stats).toHaveTextContent(english.workflowPage.failedRuns(1));
    expect(stats).toHaveTextContent(`${english.workflowPage.successRate}50 %`);
    expect(stats).toHaveTextContent(`${english.workflowPage.averageDuration}1s`);
  });

  it('shows no summary when there is no run', async () => {
    openWorkflow([]);

    await screen.findByText(english.workflowPage.noRuns);
    expect(
      screen.queryByRole('region', { name: english.workflowPage.statsTitle }),
    ).not.toBeInTheDocument();
  });

  it('turns web addresses and dates in a step into links and dates', async () => {
    openWorkflow([
      {
        ...SUCCEEDED,
        nodes: [
          {
            nodeId: 'create_task',
            input: { created_at: '2026-11-29T10:05:00.000Z' },
            output: { url: 'https://todoist.com/app/task/8123' },
          },
        ],
      },
    ]);

    const run = await openRun(english.workflowPage.outcome.succeeded);

    expect(within(run).getByRole('link', { name: 'todoist.com/app/task/8123' })).toHaveAttribute(
      'href',
      'https://todoist.com/app/task/8123',
    );
    expect(within(run).getByRole('row', { name: /^Created at/ }).querySelector('time')).toHaveAttribute(
      'datetime',
      '2026-11-29T10:05:00.000Z',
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
      await screen.findByRole('heading', { level: 1, name: english.workflowPage.notFoundTitle }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: english.workflowPage.backToList }),
    ).toHaveAttribute('href', '/workflows');
  });
});
