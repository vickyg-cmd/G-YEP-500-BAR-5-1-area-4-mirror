import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  answerRoute,
  fakeFetch,
  installFakeServer,
  renderApp,
  sentRequests,
  VALID_SESSION,
} from '../testing/render-app.tsx';
import { english } from '../translations/english.ts';
import type { WorkflowSummary } from '../workflows/workflow-types.ts';

installFakeServer();

const EVERY_5_MINUTES: WorkflowSummary = {
  id: '6f1c1f43-6c55-4a5d-9a43-2c1c7f8d0a01',
  name: 'Every 5 minutes',
  enabled: true,
  createdAt: '2026-11-29T10:00:00.000Z',
  updatedAt: '2026-11-29T10:00:00.000Z',
};
const MONDAY_REPORT: WorkflowSummary = {
  ...EVERY_5_MINUTES,
  id: '0b7e4bb4-31b6-4b0c-a1c4-1f2a8c3e9b02',
  name: 'Monday report',
  enabled: false,
};

function itemOf(name: string) {
  return screen.getByRole('link', { name }).closest('li')!;
}

describe('the workflows page', () => {
  it('lists the workflows with their state, in words', async () => {
    answerRoute('GET /workflows', 200, [EVERY_5_MINUTES, MONDAY_REPORT]);
    renderApp('/workflows', { session: VALID_SESSION });

    expect(await screen.findByRole('link', { name: 'Every 5 minutes' })).toHaveAttribute(
      'href',
      `/workflows/${EVERY_5_MINUTES.id}`,
    );
    expect(itemOf('Every 5 minutes')).toHaveTextContent(english.workflows.enabled);
    expect(itemOf('Monday report')).toHaveTextContent(english.workflows.disabled);
  });

  it('says how many workflows there are and how many are enabled', async () => {
    answerRoute('GET /workflows', 200, [EVERY_5_MINUTES, MONDAY_REPORT]);
    renderApp('/workflows', { session: VALID_SESSION });

    expect(
      await screen.findByText(english.workflowsPage.summary(2, 1)),
    ).toBeInTheDocument();
  });

  it('says which workflow each button changes', async () => {
    answerRoute('GET /workflows', 200, [EVERY_5_MINUTES, MONDAY_REPORT]);
    renderApp('/workflows', { session: VALID_SESSION });

    const button = within(
      itemOf((await screen.findByRole('link', { name: 'Monday report' })).textContent!),
    ).getByRole('button', { name: english.workflows.enable });
    expect(button).toHaveAccessibleDescription('Monday report');
  });

  it('disables a workflow once the server has saved it', async () => {
    answerRoute('GET /workflows', 200, [EVERY_5_MINUTES]);
    answerRoute(`PATCH /workflows/${EVERY_5_MINUTES.id}`, 200, {
      ...EVERY_5_MINUTES,
      enabled: false,
    });
    renderApp('/workflows', { session: VALID_SESSION });

    await userEvent
      .setup()
      .click(await screen.findByRole('button', { name: english.workflows.disable }));

    expect(
      await screen.findByRole('button', { name: english.workflows.enable }),
    ).toBeInTheDocument();
    expect(itemOf('Every 5 minutes')).toHaveTextContent(english.workflows.disabled);
    expect(sentRequests()).toContainEqual({
      path: `/workflows/${EVERY_5_MINUTES.id}`,
      method: 'PATCH',
      body: { enabled: false },
      authorization: `Bearer ${VALID_SESSION.token}`,
    });
  });

  it('keeps the state and says so when the change is not saved', async () => {
    answerRoute('GET /workflows', 200, [EVERY_5_MINUTES]);
    answerRoute(`PATCH /workflows/${EVERY_5_MINUTES.id}`, 500, {
      statusCode: 500,
      message: 'Internal server error',
    });
    renderApp('/workflows', { session: VALID_SESSION });

    await userEvent
      .setup()
      .click(await screen.findByRole('button', { name: english.workflows.disable }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      english.workflows.saveFailed,
    );
    expect(itemOf('Every 5 minutes')).toHaveTextContent(english.workflows.enabled);
  });

  it('says when the list cannot be loaded', async () => {
    fakeFetch.mockRejectedValue(new TypeError('Failed to fetch'));
    renderApp('/workflows', { session: VALID_SESSION });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      english.errors.serverUnreachable,
    );
  });
});
