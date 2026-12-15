import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  installFakeServer,
  renderApp,
  VALID_SESSION,
} from './testing/render-app.tsx';
import { english } from './translations/english.ts';

installFakeServer();

function pageHeading() {
  return screen.getByRole('heading', { level: 1 });
}

describe('the routes of the web client', () => {
  it.each([
    ['/login', english.loginPage.title],
    ['/register', english.registerPage.title],
    ['/confirm', english.confirmPage.title],
  ])('shows the right page at %s', (address, expectedTitle) => {
    renderApp(address);
    expect(pageHeading()).toHaveTextContent(expectedTitle);
  });

  it('shows the workflows to a logged-in user', () => {
    renderApp('/workflows', { session: VALID_SESSION });
    expect(pageHeading()).toHaveTextContent(english.workflowsPage.title);
  });

  it.each([
    ['/services', english.servicesPage.title],
    ['/activity', english.activityPage.title],
    ['/editor', english.editorPage.title],
    ['/failed-runs', english.failedRunsPage.title],
    ['/my-data', english.myDataPage.title],
  ])('shows the sample page at %s to a logged-in user', (address, expectedTitle) => {
    renderApp(address, { session: VALID_SESSION });
    expect(pageHeading()).toHaveTextContent(expectedTitle);
  });

  it('sends the home address to the workflows', () => {
    renderApp('/', { session: VALID_SESSION });
    expect(pageHeading()).toHaveTextContent(english.workflowsPage.title);
  });

  it('shows "page not found" for an unknown address', () => {
    renderApp('/no-such-page');
    expect(pageHeading()).toHaveTextContent(english.notFoundPage.title);
  });

  it('declares the language it is written in', async () => {
    renderApp('/login');
    expect(document.documentElement.lang).toBe('en');

    await userEvent.setup().click(screen.getByRole('button', { name: 'Español (ES)' }));

    expect(document.documentElement.lang).toBe('es');
  });

  it('starts in Spanish when the browser is set to Spanish', () => {
    vi.spyOn(window.navigator, 'language', 'get').mockReturnValue('es-ES');
    renderApp('/login');
    expect(document.documentElement.lang).toBe('es');
    vi.restoreAllMocks();
  });

  it('shows the menu on every page', () => {
    renderApp('/login');
    const menu = screen.getByRole('navigation', {
      name: english.navigation.label,
    });
    expect(menu).toBeInTheDocument();
  });
});
