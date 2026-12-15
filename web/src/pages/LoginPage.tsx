import { Link, useLocation, useNavigate } from 'react-router';
import { callServer } from '../api/api-client.ts';
import { useSession } from '../session/session-context.ts';
import type { Session } from '../session/stored-session.ts';
import type { LoginPageState } from '../session/use-server.ts';
import { useTexts } from '../translations/use-texts.ts';
import { Alert } from '../components/Alert.tsx';
import { PageTitle } from '../components/PageTitle.tsx';
import { AuthShowcase } from './AuthShowcase.tsx';
import { CredentialsForm, type Credentials } from './CredentialsForm.tsx';

export function LoginPage() {
  const texts = useTexts();
  const { startSession } = useSession();
  const navigate = useNavigate();
  const state = (useLocation().state ?? {}) as LoginPageState;

  async function logIn(credentials: Credentials) {
    const session = await callServer<Session>('/auth/login', {
      method: 'POST',
      body: credentials,
    });
    startSession(session);
    await navigate(pageToReturnTo(state.from), { replace: true });
  }

  return (
    <div className="auth">
      <div className="auth-card">
        <PageTitle title={texts.loginPage.title} />
        <p className="auth-card__intro">{texts.loginPage.intro}</p>
        {/* Shown when the page opens, right under the title, so a screen reader
            reads it with the page: no live region needed. */}
        {state.sessionEnded && (
          <Alert tone="info">{texts.loginPage.sessionEnded}</Alert>
        )}
        <CredentialsForm
          submitLabel={texts.loginPage.submit}
          passwordAutoComplete="current-password"
          refusedMessage={texts.loginPage.wrongCredentials}
          onSubmit={logIn}
        />
        <p className="auth-card__footer">
          {texts.loginPage.noAccount}{' '}
          <Link to="/register">{texts.loginPage.linkToRegister}</Link>
        </p>
      </div>
      <AuthShowcase />
    </div>
  );
}

/** Only a page of this site: never "//other-site.example". */
function pageToReturnTo(from: string | undefined): string {
  const isOwnPage =
    from !== undefined && from.startsWith('/') && !from.startsWith('//');
  return isOwnPage && from !== '/login' ? from : '/workflows';
}
