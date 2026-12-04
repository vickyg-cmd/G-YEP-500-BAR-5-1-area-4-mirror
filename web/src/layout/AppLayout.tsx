import { ChartColumn, LayoutList, Plug, Plus, Split, TriangleAlert, User, Workflow } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { callServer } from '../api/api-client.ts';
import { SidebarAccount } from './SidebarAccount.tsx';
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

  const brand = (
    <Link to="/" className="brand">
      <span className="brand__mark" aria-hidden="true">
        <Workflow size={18} strokeWidth={2.25} />
      </span>
      {texts.application.name}
    </Link>
  );
  const languageButton = (
    <button
      type="button"
      className="nav__link"
      onClick={() => setLanguage(language === 'en' ? 'es' : 'en')}
      aria-label={language === 'en' ? 'Cambiar a español' : 'Switch to English'}
      // The label is written in the language it switches to (WCAG 3.1.2).
      lang={language === 'en' ? 'es' : 'en'}
    >
      {language === 'en' ? 'ES' : 'EN'}
    </button>
  );
  const page = (
    <main key={pathname} className="page">
      <Outlet />
    </main>
  );

  if (!session) {
    return (
      <>
        <header className="app-header">
          {brand}
          <nav aria-label={texts.navigation.label}>
            <ul className="nav">
              <li>{languageButton}</li>
              <li>
                <NavLink to="/login" className="nav__link">
                  {texts.navigation.login}
                </NavLink>
              </li>
              <li>
                <NavLink to="/register" className="button button--secondary">
                  {texts.navigation.register}
                </NavLink>
              </li>
            </ul>
          </nav>
        </header>
        {page}
      </>
    );
  }

  return (
    <div className="shell">
      <header className="sidebar">
        {brand}
        <Link to="/workflows/new" className="button button--primary button--wide">
          <Plus size={16} aria-hidden="true" />
          {texts.navigation.createWorkflow}
        </Link>
        <nav aria-label={texts.navigation.label}>
          <ul className="nav">
            <li>
              <NavLink to="/workflows" className="nav__link">
                <LayoutList size={18} aria-hidden="true" />
                {texts.navigation.workflows}
              </NavLink>
            </li>
            <li>
              <NavLink to="/services" className="nav__link">
                <Plug size={18} aria-hidden="true" />
                {texts.navigation.services}
              </NavLink>
            </li>
            <li>
              <NavLink to="/activity" className="nav__link">
                <ChartColumn size={18} aria-hidden="true" />
                {texts.navigation.activity}
              </NavLink>
            </li>
            <li>
              <NavLink to="/failed-runs" className="nav__link">
                <TriangleAlert size={18} aria-hidden="true" />
                {texts.navigation.failedRuns}
              </NavLink>
            </li>
            <li>
              <NavLink to="/my-data" className="nav__link">
                <User size={18} aria-hidden="true" />
                {texts.navigation.myData}
              </NavLink>
            </li>
            <li>
              <NavLink to="/editor" className="nav__link">
                <Split size={18} aria-hidden="true" />
                {texts.navigation.editor}
              </NavLink>
            </li>
          </ul>
        </nav>
        <div className="sidebar__foot">
          {languageButton}
          <SidebarAccount onLogOut={() => void logOut()} />
        </div>
      </header>
      {page}
    </div>
  );
}
