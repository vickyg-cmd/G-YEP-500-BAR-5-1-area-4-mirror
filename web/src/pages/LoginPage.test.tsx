import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readStoredSession } from '../session/stored-session.ts';
import {
  answerWith,
  fakeFetch,
  renderApp,
  sentRequests,
  installFakeServer,
  VALID_SESSION,
} from '../testing/render-app.tsx';
import { english } from '../translations/english.ts';

installFakeServer();

async function logIn(email: string, password: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(english.credentialsForm.email), email);
  await user.type(screen.getByLabelText(english.credentialsForm.password), password);
  await user.click(screen.getByRole('button', { name: english.loginPage.submit }));
}

describe('the login page', () => {
  it('logs in, keeps the token and opens the workflows', async () => {
    answerWith(200, VALID_SESSION);
    renderApp('/login');

    await logIn('ana@example.com', 'correct horse battery staple');

    expect(
      await screen.findByText(english.workflowsPage.empty),
    ).toBeInTheDocument();
    expect(sentRequests()).toEqual([
      {
        path: '/auth/login',
        method: 'POST',
        body: { email: 'ana@example.com', password: 'correct horse battery staple' },
        authorization: undefined,
      },
      {
        path: '/auth/me',
        method: 'GET',
        body: undefined,
        authorization: `Bearer ${VALID_SESSION.token}`,
      },
      // The workflows page, already with the new token.
      {
        path: '/workflows',
        method: 'GET',
        body: undefined,
        authorization: `Bearer ${VALID_SESSION.token}`,
      },
    ]);
    expect(readStoredSession()?.token).toBe(VALID_SESSION.token);
  });

  it('says the email or password is wrong and keeps no token', async () => {
    answerWith(401, {
      statusCode: 401,
      error: 'Unauthorized',
      message: 'Invalid email or password',
    });
    renderApp('/login');

    await logIn('ana@example.com', 'not the right password');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      english.loginPage.wrongCredentials,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      english.loginPage.title,
    );
    expect(readStoredSession()).toBeUndefined();
  });

  it('shows a field error from the server next to its field', async () => {
    answerWith(400, {
      statusCode: 400,
      error: 'Bad Request',
      message: 'The request is invalid',
      errors: [{ path: 'email', message: 'email must be an email' }],
    });
    renderApp('/login');

    await logIn('not-an-email', 'whatever password');

    const email = screen.getByLabelText(english.credentialsForm.email);
    expect(await screen.findByText('email must be an email')).toBeInTheDocument();
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(email).toHaveAccessibleDescription('email must be an email');
  });

  it('says when the server cannot be reached', async () => {
    fakeFetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    renderApp('/login');

    await logIn('ana@example.com', 'correct horse battery staple');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      english.errors.serverUnreachable,
    );
  });

  it('opens the page the user wanted before logging in', async () => {
    answerWith(200, VALID_SESSION);
    renderApp('/workflows');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      english.loginPage.title,
    );

    await logIn('ana@example.com', 'correct horse battery staple');

    expect(
      await screen.findByRole('heading', { name: english.workflowsPage.title }),
    ).toBeInTheDocument();
  });
});
