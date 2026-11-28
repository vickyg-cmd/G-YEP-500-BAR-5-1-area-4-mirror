import { NavLink, Outlet } from 'react-router';
import { useTexts } from '../translations/use-texts.ts';

export function AppLayout() {
  const texts = useTexts();
  return (
    <>
      <header>
        <p>{texts.application.name}</p>
        <nav aria-label={texts.navigation.label}>
          <ul>
            <li>
              <NavLink to="/workflows">{texts.navigation.workflows}</NavLink>
            </li>
            <li>
              <NavLink to="/login">{texts.navigation.login}</NavLink>
            </li>
            <li>
              <NavLink to="/register">{texts.navigation.register}</NavLink>
            </li>
          </ul>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}
