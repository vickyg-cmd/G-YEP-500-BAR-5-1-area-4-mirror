import {
  ChartColumn,
  LayoutList,
  Menu,
  Plug,
  Plus,
  Split,
  TriangleAlert,
  User,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { callServer } from '../api/api-client.ts';
import { Dialog } from '../components/Dialog.tsx';
import { SidebarAccount } from './SidebarAccount.tsx';
import { ThemeSwitch } from './ThemeSwitch.tsx';
import { useSession } from '../session/session-context.ts';
import { useTexts } from '../translations/use-texts.ts';
import { useLanguage } from '../translations/use-language.ts';

export function AppLayout() {
  const texts = useTexts();
  const { session, endSession } = useSession();
  const { language, setLanguage } = useLanguage();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  async function logOut() {
    // The server deletes the session, so the token stops working everywhere.
    // The page forgets it even if the server cannot be reached.
    await callServer('/auth/logout', {
      method: 'POST',
      sessionToken: session?.token,
    }).catch(() => undefined);
    setIsMenuOpen(false);
    endSession();
    await navigate('/login', { replace: true });
  }

  const skipLink = (
    <a href="#main" className="skip-link">
      {texts.navigation.skipToContent}
    </a>
  );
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
      className="nav__link nav__link--compact"
      onClick={() => setLanguage(language === 'en' ? 'es' : 'en')}
      aria-label={language === 'en' ? 'Español (ES)' : 'English (EN)'}
      // The label is written in the language it switches to (WCAG 3.1.2).
      lang={language === 'en' ? 'es' : 'en'}
    >
      {language === 'en' ? 'ES' : 'EN'}
    </button>
  );

  const links: { to: string; Icon: LucideIcon; text: string }[] = [
    { to: '/workflows', Icon: LayoutList, text: texts.navigation.workflows },
    { to: '/services', Icon: Plug, text: texts.navigation.services },
    { to: '/activity', Icon: ChartColumn, text: texts.navigation.activity },
    { to: '/failed-runs', Icon: TriangleAlert, text: texts.navigation.failedRuns },
    { to: '/my-data', Icon: User, text: texts.navigation.myData },
    { to: '/editor', Icon: Split, text: texts.navigation.editor },
  ];
  const isCreating = pathname === '/workflows/new';
  const closeMenu = () => setIsMenuOpen(false);
  const navigation = session ? (
    <>
      <Link
        to="/workflows/new"
        className="button button--primary button--wide"
        onClick={closeMenu}
      >
        <Plus size={16} aria-hidden="true" />
        {texts.navigation.createWorkflow}
      </Link>
      <nav aria-label={texts.navigation.label}>
        <ul className="nav">
          {links.map(({ to, Icon, text }) => (
            <li key={to}>
              <NavLink to={to} end={to === '/workflows' && isCreating} className="nav__link" onClick={closeMenu}>
                <Icon size={18} aria-hidden="true" />
                {text}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="sidebar__foot">
        <div className="sidebar__settings">
          {languageButton}
          <ThemeSwitch />
        </div>
        <SidebarAccount onLogOut={() => void logOut()} />
      </div>
    </>
  ) : null;

  // Both layouts share the same <div> root so that React reconciles them as
  // the same element when the session ends. This keeps <main> mounted during
  // the session→no-session transition (AccountDeletedPage calls endSession in
  // an effect, so the page would otherwise be remounted in the other tree and
  // the DOM node found by tests would leave the document).
  return (
    <div className={session ? 'shell' : undefined}>
      {skipLink}
      {session ? (
        <header className="sidebar">
          {brand}
          <button
            type="button"
            className="icon-button sidebar__menu-button"
            aria-haspopup="dialog"
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen(true)}
          >
            <Menu size={22} aria-hidden="true" />
            <span className="visually-hidden">{texts.navigation.menu}</span>
          </button>
          <div className="sidebar__content">{navigation}</div>
        </header>
      ) : (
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
      )}
      {session ? (
        <Dialog
          isOpen={isMenuOpen}
          onClose={closeMenu}
          title={texts.navigation.menu}
          placement="side"
        >
          <div className="drawer-menu">{navigation}</div>
        </Dialog>
      ) : null}
      <main key={pathname} id="main" tabIndex={-1} className="page">
        <Outlet />
      </main>
    </div>
  );
}
