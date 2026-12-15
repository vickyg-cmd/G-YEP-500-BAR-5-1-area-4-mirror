import { screen } from '@testing-library/react';
import {
  installFakeServer,
  renderApp,
  VALID_SESSION,
} from '../testing/render-app.tsx';
import { english } from '../translations/english.ts';

installFakeServer();

const page = english.activityPage;

describe('the activity page', () => {
  it('shows the title', () => {
    renderApp('/activity', { session: VALID_SESSION });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      page.title,
    );
  });

  it('shows the three summary stats', () => {
    renderApp('/activity', { session: VALID_SESSION });
    expect(screen.getByText(page.runs)).toBeInTheDocument();
    expect(screen.getByText(page.failureRate)).toBeInTheDocument();
    expect(screen.getByText(page.averageDuration)).toBeInTheDocument();
  });

  it('shows a bar for each day of the week', () => {
    renderApp('/activity', { session: VALID_SESSION });
    for (const day of page.days) {
      expect(screen.getByText(day)).toBeInTheDocument();
    }
  });

  it('shows the most failing workflows section', () => {
    renderApp('/activity', { session: VALID_SESSION });
    expect(
      screen.getByRole('heading', { name: page.mostFailing }),
    ).toBeInTheDocument();
    for (const name of page.sampleNames) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
  });

  it('has the period selector', () => {
    renderApp('/activity', { session: VALID_SESSION });
    expect(
      screen.getByRole('combobox', { name: page.period }),
    ).toBeInTheDocument();
    expect(screen.getByRole('option', { name: page.lastSevenDays })).toBeInTheDocument();
  });
});
