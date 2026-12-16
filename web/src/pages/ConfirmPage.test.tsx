import { screen } from '@testing-library/react';
import { renderApp } from '../testing/render-app.tsx';
import { english } from '../translations/english.ts';

describe('the confirm page', () => {
  it('shows the title', () => {
    renderApp('/confirm');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      english.confirmPage.title,
    );
  });

  it('has a link back to the login page', () => {
    renderApp('/confirm');
    expect(
      screen.getByRole('link', { name: english.confirmPage.backToLogin }),
    ).toHaveAttribute('href', '/login');
  });

  it('shows the send-again button as disabled', () => {
    renderApp('/confirm');
    expect(
      screen.getByRole('button', { name: english.confirmPage.sendAgain }),
    ).toHaveAttribute('aria-disabled', 'true');
  });
});
