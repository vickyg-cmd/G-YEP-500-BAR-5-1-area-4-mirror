import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import {
  answerRoute,
  renderApp,
  sentRequests,
  installFakeServer,
  VALID_SESSION,
} from '../testing/render-app.tsx';
import { LoginPage } from '../pages/LoginPage.tsx';
import { english } from '../translations/english.ts';
import { SessionProvider } from './SessionProvider.tsx';
import { readStoredSession, storeSession } from './stored-session.ts';
import { useServer } from './use-server.ts';

installFakeServer();

/** A page that calls the server with the session, as #74's pages will. */
function PageThatCallsTheServer() {
  const callWithSession = useServer();
  return (
    <button
      type="button"
      onClick={() => void callWithSession('/workflows').catch(() => undefined)}
    >
      load
    </button>
  );
}

function renderPageThatCallsTheServer() {
  storeSession(VALID_SESSION);
  render(
    <MemoryRouter initialEntries={['/workflows']}>
      <SessionProvider>
        <Routes>
          <Route path="workflows" element={<PageThatCallsTheServer />} />
          <Route path="login" element={<h1>login page</h1>} />
        </Routes>
      </SessionProvider>
    </MemoryRouter>,
  );
}

describe('the session', () => {
  it('sends a page that needs a session to the login page', () => {
    renderApp('/workflows');

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      english.loginPage.title,
    );
  });

  it('is kept after a reload of the page', () => {
    storeSession(VALID_SESSION);

    const { unmount } = renderApp('/workflows');
    unmount();
    renderApp('/workflows');

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      english.workflowsPage.title,
    );
  });

  it('is forgotten once it has expired', () => {
    storeSession({ ...VALID_SESSION, expiresAt: '2020-01-01T00:00:00.000Z' });

    renderApp('/workflows');

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      english.loginPage.title,
    );
    expect(readStoredSession()).toBeUndefined();
  });

  it('sends the token with every call to the server', async () => {
    renderPageThatCallsTheServer();

    await userEvent.setup().click(screen.getByRole('button', { name: 'load' }));

    expect(sentRequests()[0]?.authorization).toBe(`Bearer ${VALID_SESSION.token}`);
  });

  it('ends when the server refuses the token, and sends to the login page', async () => {
    answerRoute('GET /workflows', 401, { statusCode: 401, error: 'Unauthorized', message: 'No session' });
    renderPageThatCallsTheServer();

    await userEvent.setup().click(screen.getByRole('button', { name: 'load' }));

    expect(
      await screen.findByRole('heading', { name: 'login page' }),
    ).toBeInTheDocument();
    expect(readStoredSession()).toBeUndefined();
  });

  it('tells the user why they must log in again', async () => {
    answerRoute('GET /workflows', 401, { statusCode: 401, error: 'Unauthorized', message: 'No session' });
    storeSession(VALID_SESSION);
    render(
      <MemoryRouter initialEntries={['/workflows']}>
        <SessionProvider>
          <Routes>
            <Route path="workflows" element={<PageThatCallsTheServer />} />
            <Route path="login" element={<LoginPage />} />
          </Routes>
        </SessionProvider>
      </MemoryRouter>,
    );

    await userEvent.setup().click(screen.getByRole('button', { name: 'load' }));

    expect(
      await screen.findByText(english.loginPage.sessionEnded),
    ).toBeInTheDocument();
  });

  it('logs out at the server, forgets the token and opens the login page', async () => {
    answerRoute('POST /auth/logout', 204);
    renderApp('/workflows', { session: VALID_SESSION });

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: english.navigation.account }));
    await user.click(screen.getByRole('button', { name: english.navigation.logout }));

    expect(
      await screen.findByRole('heading', { name: english.loginPage.title }),
    ).toBeInTheDocument();
    expect(sentRequests()).toContainEqual({
      path: '/auth/logout',
      method: 'POST',
      body: undefined,
      authorization: `Bearer ${VALID_SESSION.token}`,
    });
    expect(readStoredSession()).toBeUndefined();
  });

  it('shows "log out" only to a logged-in user', () => {
    renderApp('/login');
    const menu = screen.getByRole('navigation', { name: english.navigation.label });

    expect(
      within(menu).queryByRole('button', { name: english.navigation.logout }),
    ).not.toBeInTheDocument();
    expect(
      within(menu).getByRole('link', { name: english.navigation.register }),
    ).toBeInTheDocument();
  });
});
