import { Link, useNavigate } from 'react-router';
import { callServer } from '../api/api-client.ts';
import { useSession } from '../session/session-context.ts';
import type { Session } from '../session/stored-session.ts';
import { useTexts } from '../translations/use-texts.ts';
import { PageTitle } from '../components/PageTitle.tsx';
import { CredentialsForm, type Credentials } from './CredentialsForm.tsx';

export function RegisterPage() {
  const texts = useTexts();
  const { startSession } = useSession();
  const navigate = useNavigate();

  // The server creates the account without a session, so the page logs in
  // right after: the user lands on their workflows, not on the login form.
  async function register(credentials: Credentials) {
    await callServer('/auth/register', { method: 'POST', body: credentials });
    const session = await callServer<Session>('/auth/login', {
      method: 'POST',
      body: credentials,
    });
    startSession(session);
    await navigate('/workflows', { replace: true });
  }

  return (
    <>
      <PageTitle title={texts.registerPage.title} />
      <CredentialsForm
        submitLabel={texts.registerPage.submit}
        passwordAutoComplete="new-password"
        passwordHint={texts.registerPage.passwordHint}
        onSubmit={register}
      />
      <p>
        {texts.registerPage.haveAccount}{' '}
        <Link to="/login">{texts.registerPage.linkToLogin}</Link>
      </p>
    </>
  );
}
