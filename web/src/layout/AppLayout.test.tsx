import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  answerRoute,
  installFakeServer,
  renderApp,
  VALID_SESSION,
} from '../testing/render-app.tsx';
import { english } from '../translations/english.ts';

installFakeServer();

afterEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

describe('the frame around every page', () => {
  it('offers a link that skips to the content of the page', async () => {
    renderApp('/workflows', { session: VALID_SESSION });

    const skipLink = await screen.findByRole('link', { name: english.navigation.skipToContent });

    expect(skipLink).toHaveAttribute('href', '#main');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
  });

  it('opens the menu in a dialog and closes it once a page is chosen', async () => {
    renderApp('/workflows', { session: VALID_SESSION });
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: english.navigation.menu }));
    const menu = screen.getByRole('dialog', { name: english.navigation.menu });
    expect(menu).toHaveAttribute('open');
    await user.click(within(menu).getByRole('link', { name: english.navigation.services }));

    expect(menu).not.toHaveAttribute('open');
    expect(
      await screen.findByRole('heading', { level: 1, name: english.servicesPage.title }),
    ).toBeInTheDocument();
  });

  it('keeps Workflows marked on a workflow page but not while creating one', async () => {
    answerRoute('GET /workflows/w9', 404, { statusCode: 404, message: 'Workflow not found' });
    answerRoute('GET /workflows/w9/runs', 404, { statusCode: 404, message: 'Workflow not found' });
    const { unmount } = renderApp('/workflows/w9', { session: VALID_SESSION });

    expect(
      await screen.findByRole('link', { name: english.navigation.workflows }),
    ).toHaveAttribute('aria-current', 'page');
    unmount();

    answerRoute('GET /about.json', 200, { version: 1, services: [] });
    renderApp('/workflows/new', { session: VALID_SESSION });

    expect(
      await screen.findByRole('link', { name: english.navigation.workflows }),
    ).not.toHaveAttribute('aria-current');
  });

  it('switches to the dark theme, remembers it, and can follow the device again', async () => {
    renderApp('/workflows', { session: VALID_SESSION });
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: english.navigation.themes.dark }));

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('area-theme')).toBe('dark');
    expect(screen.getByRole('button', { name: english.navigation.themes.dark })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(screen.getByRole('button', { name: english.navigation.themes.system }));

    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(localStorage.getItem('area-theme')).toBeNull();
  });
});
