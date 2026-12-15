import { LayoutList, Plug, Workflow } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { callServer } from '../api/api-client.ts';
import { AccountMenu } from './AccountMenu.tsx';
import { useSession } from '../session/session-context.ts';
import { useTexts } from '../translations/use-texts.ts';
import { useLanguage } from '../translations/LanguageProvider.tsx';

export function AppLayout() {
  const texts = useTexts();
  const { session, endSession } = useSession();
  const { language, setLanguage } = useLanguage();
  const navigate = useNavigate();
  const { pathname } = useLocation();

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
      <header className="app-header">
        <div className="app-header__inner">
          <Link to="/" className="brand">
            <span className="brand__mark" aria-hidden="true">
              <Workflow size={18} strokeWidth={2.25} />
            </span>
            {texts.application.name}
          </Link>
          <nav aria-label={texts.navigation.label}>
            <ul className="nav">
              <li>
                <button
                  type="button"
                  className="nav__link"
                  onClick={() => setLanguage(language === 'en' ? 'es' : 'en')}
                  aria-label={language === 'en' ? 'Cambiar a español' : 'Switch to English'}
                >
                  {language === 'en' ? 'ES' : 'EN'}
                </button>
              </li>
              {session ? (
                <>
                  <li>
                    <NavLink to="/workflows" className="nav__link">
                      <LayoutList size={16} aria-hidden="true" />
                      {texts.navigation.workflows}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/services" className="nav__link">
                      <Plug size={16} aria-hidden="true" />
                      {texts.navigation.services}
                    </NavLink>
                  </li>
                  <li>
                    <AccountMenu onLogOut={() => void logOut()} />
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <NavLink to="/login" className="nav__link">
                      {texts.navigation.login}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/register" className="button button--primary">
                      {texts.navigation.register}
                    </NavLink>
                  </li>
                </>
              )}
            </ul>
          </nav>
        </div>
      </header>
      <main key={pathname} className="page">
        <Outlet />
      </main>
    </>
  );
}
