import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readStoredSession } from '../session/stored-session.ts';
import {
  answerWith,
  renderApp,
  sentRequests,
  installFakeServer,
  VALID_SESSION,
} from '../testing/render-app.tsx';
import { english } from '../translations/english.ts';

installFakeServer();

async function register(email: string, password: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(english.credentialsForm.email), email);
  await user.type(screen.getByLabelText(english.credentialsForm.password), password);
  await user.click(
    screen.getByRole('button', { name: english.registerPage.submit }),
  );
}

describe('the register page', () => {
  it('creates the account, logs in and opens the workflows', async () => {
    answerWith(201, { id: 'id-of-ana', email: 'ana@example.com' });
    answerWith(200, VALID_SESSION);
    renderApp('/register');

    await register('ana@example.com', 'correct horse battery staple');

    expect(
      await screen.findByText(english.workflowsPage.empty),
    ).toBeInTheDocument();
    expect(sentRequests().map((request) => request.path)).toEqual([
      '/auth/register',
      '/auth/login',
      '/auth/me',
      '/workflows',
    ]);
    expect(readStoredSession()?.token).toBe(VALID_SESSION.token);
  });

  it('shows the password rule, linked to the password field', () => {
    renderApp('/register');

    expect(
      screen.getByLabelText(english.credentialsForm.password),
    ).toHaveAccessibleDescription(english.registerPage.passwordHint);
  });

  it('shows each error of the server next to its field', async () => {
    answerWith(400, {
      statusCode: 400,
      error: 'Bad Request',
      message: 'The request is invalid',
      errors: [
        { path: 'email', message: 'This email is already used' },
        {
          path: 'password',
          message: 'password must be longer than or equal to 15 characters',
        },
      ],
    });
    renderApp('/register');

    await register('ana@example.com', '12345678');

    const password = screen.getByLabelText(english.credentialsForm.password);
    expect(
      await screen.findByText('This email is already used'),
    ).toBeInTheDocument();
    expect(password).toHaveAttribute('aria-invalid', 'true');
    expect(password).toHaveAccessibleDescription(
      `${english.registerPage.passwordHint} password must be longer than or equal to 15 characters`,
    );
    expect(sentRequests()).toHaveLength(1);
    expect(readStoredSession()).toBeUndefined();
  });
});
