import { NavLink, Outlet, useNavigate } from 'react-router';
import { callServer } from '../api/api-client.ts';
import { useSession } from '../session/session-context.ts';
import { useTexts } from '../translations/use-texts.ts';

export function AppLayout() {
  const texts = useTexts();
  const { session, endSession } = useSession();
  const navigate = useNavigate();

  async function logOut() {
    // The server deletes the session, so the token stops working everywhere.
    // The page forgets it even if the server cannot be reached.
    await callServer('/auth/logout', {
      method: 'POST',
      sessionToken: session?.token,
    }).catch(() => undefined);
    endSession();
    await navigate('/login', { replace: true });
  }

  return (
    <>
      <header>
        <p>{texts.application.name}</p>
        <nav aria-label={texts.navigation.label}>
          <ul>
            {session ? (
              <>
                <li>
                  <NavLink to="/workflows">{texts.navigation.workflows}</NavLink>
                </li>
                <li>
                  <button type="button" onClick={() => void logOut()}>
                    {texts.navigation.logout}
                  </button>
                </li>
              </>
            ) : (
              <>
                <li>
                  <NavLink to="/login">{texts.navigation.login}</NavLink>
                </li>
                <li>
                  <NavLink to="/register">{texts.navigation.register}</NavLink>
                </li>
              </>
            )}
          </ul>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}
