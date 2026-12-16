import { screen } from '@testing-library/react';
import { renderApp } from '../testing/render-app.tsx';
import { english } from '../translations/english.ts';

describe('the not-found page', () => {
  it('shows the title', () => {
    renderApp('/no-such-page');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      english.notFoundPage.title,
    );
  });

  it('has a link back to the workflows', () => {
    renderApp('/no-such-page');
    expect(
      screen.getByRole('link', { name: english.notFoundPage.linkToWorkflows }),
    ).toHaveAttribute('href', '/workflows');
  });

  it('shows the explanatory text', () => {
    renderApp('/no-such-page');
    expect(screen.getByText(english.notFoundPage.text)).toBeInTheDocument();
  });
});
