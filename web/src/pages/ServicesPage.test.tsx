import { screen } from '@testing-library/react';
import {
  installFakeServer,
  renderApp,
  VALID_SESSION,
} from '../testing/render-app.tsx';
import { english } from '../translations/english.ts';

installFakeServer();

const page = english.servicesPage;

describe('the services page', () => {
  it('shows the title', () => {
    renderApp('/services', { session: VALID_SESSION });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      page.title,
    );
  });

  it('lists all five services', () => {
    renderApp('/services', { session: VALID_SESSION });
    for (const name of ['GitHub', 'Todoist', 'Dropbox', 'Notion', 'Timer']) {
      expect(screen.getByRole('heading', { name, level: 2 })).toBeInTheDocument();
    }
  });

  it('shows connected services before disconnected ones', () => {
    renderApp('/services', { session: VALID_SESSION });
    const headings = screen
      .getAllByRole('heading', { level: 2 })
      .map((h) => h.textContent);
    const githubIndex = headings.indexOf('GitHub');
    const dropboxIndex = headings.indexOf('Dropbox');
    expect(githubIndex).toBeLessThan(dropboxIndex);
  });

  it('shows the connected badge for GitHub and Todoist', () => {
    renderApp('/services', { session: VALID_SESSION });
    const badges = screen.getAllByText(page.connected);
    expect(badges).toHaveLength(2);
  });

  it('marks disconnected service buttons as disabled', () => {
    renderApp('/services', { session: VALID_SESSION });
    const connectButtons = screen.getAllByRole('button', { name: page.connect });
    for (const button of connectButtons) {
      expect(button).toHaveAttribute('aria-disabled', 'true');
    }
  });

  it('marks disconnect buttons as disabled', () => {
    renderApp('/services', { session: VALID_SESSION });
    const disconnectButtons = screen.getAllByRole('button', {
      name: page.disconnect,
    });
    for (const button of disconnectButtons) {
      expect(button).toHaveAttribute('aria-disabled', 'true');
    }
  });

  it('shows Timer as requiring no account', () => {
    renderApp('/services', { session: VALID_SESSION });
    expect(screen.getByText(page.noAccount)).toBeInTheDocument();
  });
});
