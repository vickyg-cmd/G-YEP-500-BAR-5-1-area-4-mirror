import { screen } from '@testing-library/react';
import {
  installFakeServer,
  renderApp,
  VALID_SESSION,
} from '../testing/render-app.tsx';
import { english } from '../translations/english.ts';

installFakeServer();

const page = english.failedRunsPage;

describe('the failed runs page', () => {
  it('shows the title', () => {
    renderApp('/failed-runs', { session: VALID_SESSION });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      page.title,
    );
  });

  it('lists each sample failed run by workflow name', () => {
    renderApp('/failed-runs', { session: VALID_SESSION });
    for (const sample of page.samples) {
      expect(
        screen.getByRole('heading', { name: sample.workflow }),
      ).toBeInTheDocument();
    }
  });

  it('shows the failure reason for each run', () => {
    renderApp('/failed-runs', { session: VALID_SESSION });
    for (const sample of page.samples) {
      expect(screen.getByText(sample.reason)).toBeInTheDocument();
    }
  });

  it('has an inspect link and a replay button for each run', () => {
    renderApp('/failed-runs', { session: VALID_SESSION });
    expect(screen.getAllByRole('link', { name: page.inspect })).toHaveLength(
      page.samples.length,
    );
    expect(
      screen.getAllByRole('button', { name: page.replay }),
    ).toHaveLength(page.samples.length);
  });

  it('marks replay buttons as disabled (not live yet)', () => {
    renderApp('/failed-runs', { session: VALID_SESSION });
    for (const button of screen.getAllByRole('button', { name: page.replay })) {
      expect(button).toHaveAttribute('aria-disabled', 'true');
    }
  });
});
