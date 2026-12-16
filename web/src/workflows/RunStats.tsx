import type { ReactNode } from 'react';
import { useTexts } from '../translations/use-texts.ts';
import { formatDateAndTime, formatDuration, formatRelative } from './format-date.ts';
import { computeRunStats } from './run-stats.ts';
import type { Run } from './workflow-types.ts';

const HISTORY_LENGTH = 30;

export function RunStats({ runs, now }: { runs: Run[]; now: number }) {
  const texts = useTexts();
  const page = texts.workflowPage;
  const locale = texts.application.locale;
  const stats = computeRunStats(runs);
  const history = runs.slice(0, HISTORY_LENGTH).reverse();
  return (
    <section className="card run-summary" aria-labelledby="run-stats-title">
      <h2 id="run-stats-title" className="visually-hidden">
        {page.statsTitle}
      </h2>
      <dl className="run-summary__facts">
        <Fact label={page.totalRuns}>
          {stats.total}
          {stats.failed > 0 && (
            <span className="run-summary__note">{page.failedRuns(stats.failed)}</span>
          )}
        </Fact>
        <Fact label={page.successRate}>
          {stats.successRate === undefined ? page.noValue : `${stats.successRate} %`}
        </Fact>
        <Fact label={page.lastRun}>
          {stats.lastStartedAt === undefined
            ? page.noValue
            : formatRelative(stats.lastStartedAt, now, locale)}
        </Fact>
        <Fact label={page.averageDuration}>
          {stats.averageDurationInMilliseconds === undefined
            ? page.noValue
            : formatDuration(stats.averageDurationInMilliseconds, locale)}
        </Fact>
      </dl>
      <div className="history" aria-hidden="true">
        <span className="history__bars">
          {history.map((run, index) => (
            <span
              key={run.id}
              className={`history__bar history__bar--${run.outcome}`}
              style={{ animationDelay: `${index * 12}ms` }}
              title={page.historyItem(
                formatDateAndTime(run.startedAt, locale),
                page.outcome[run.outcome],
              )}
            />
          ))}
        </span>
        <span className="history__label">{page.historyTitle(history.length)}</span>
      </div>
    </section>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="run-summary__fact">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
