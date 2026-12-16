import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  answerRoute,
  fakeFetch,
  installFakeServer,
  renderApp,
  VALID_SESSION,
} from '../testing/render-app.tsx';
import { english } from '../translations/english.ts';

installFakeServer();

const page = english.servicesPage;

const SERVICES = [
  { id: 'github', name: 'GitHub', available: true, connected: true },
  { id: 'todoist', name: 'Todoist', available: true, connected: false },
  { id: 'notion', name: 'Notion', available: false, connected: false },
];

describe('the services page', () => {
  it('shows the title', async () => {
    answerRoute('GET /services', 200, SERVICES);
    renderApp('/services', { session: VALID_SESSION });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      page.title,
    );
  });

  it('lists services loaded from the server', async () => {
    answerRoute('GET /services', 200, SERVICES);
    renderApp('/services', { session: VALID_SESSION });
    expect(await screen.findByText('GitHub')).toBeInTheDocument();
    expect(screen.getByText('Todoist')).toBeInTheDocument();
    expect(screen.getByText('Notion')).toBeInTheDocument();
  });

  it('shows connected badge for connected services', async () => {
    answerRoute('GET /services', 200, SERVICES);
    renderApp('/services', { session: VALID_SESSION });
    await screen.findByText('GitHub');
    expect(screen.getByText(page.connected)).toBeInTheDocument();
  });

  it('shows a connect button for available but not connected services', async () => {
    answerRoute('GET /services', 200, SERVICES);
    renderApp('/services', { session: VALID_SESSION });
    expect(await screen.findByRole('button', { name: page.connect })).toBeInTheDocument();
  });

  it('says when a connection cannot start, and lets the user try again', async () => {
    answerRoute('GET /services', 200, SERVICES);
    answerRoute('POST /services/todoist/authorization', 500, {});
    renderApp('/services', { session: VALID_SESSION });
    const connect = await screen.findByRole('button', { name: page.connect });

    await userEvent.setup().click(connect);

    expect(await screen.findByRole('alert')).toHaveTextContent(page.connectError);
    expect(connect).toBeEnabled();
  });

  it('shows unavailable label for services that cannot be connected', async () => {
    answerRoute('GET /services', 200, SERVICES);
    renderApp('/services', { session: VALID_SESSION });
    await screen.findByText('GitHub');
    expect(screen.getByText(page.unavailable)).toBeInTheDocument();
  });

  it('shows an alert when the list cannot be loaded', async () => {
    fakeFetch.mockRejectedValue(new TypeError('Failed to fetch'));
    renderApp('/services', { session: VALID_SESSION });
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});
