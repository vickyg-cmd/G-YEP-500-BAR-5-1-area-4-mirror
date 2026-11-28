import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { AppRoutes } from './AppRoutes.tsx';
import { english } from './translations/english.ts';

function openAddress(address: string) {
  render(
    <MemoryRouter initialEntries={[address]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

function pageHeading() {
  return screen.getByRole('heading', { level: 1 });
}

describe('the routes of the web client', () => {
  it.each([
    ['/login', english.loginPage.title],
    ['/register', english.registerPage.title],
    ['/workflows', english.workflowsPage.title],
  ])('shows the right page at %s', (address, expectedTitle) => {
    openAddress(address);
    expect(pageHeading()).toHaveTextContent(expectedTitle);
  });

  it('sends the home address to the workflows', () => {
    openAddress('/');
    expect(pageHeading()).toHaveTextContent(english.workflowsPage.title);
  });

  it('shows "page not found" for an unknown address', () => {
    openAddress('/no-such-page');
    expect(pageHeading()).toHaveTextContent(english.notFoundPage.title);
  });

  it('shows the menu on every page', () => {
    openAddress('/login');
    const menu = screen.getByRole('navigation', {
      name: english.navigation.label,
    });
    expect(menu).toBeInTheDocument();
  });
});
