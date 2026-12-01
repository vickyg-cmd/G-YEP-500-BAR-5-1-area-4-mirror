import { Activity, CircleCheck, Clock, Gauge, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTexts } from '../translations/use-texts.ts';
import { formatDateAndTime, formatDuration, formatRelative } from './format-date.ts';
import { computeRunStats } from './run-stats.ts';
import type { Run } from './workflow-types.ts';

const HISTORY_LENGTH = 30;

export function RunStats({ runs, now }: { runs: Run[]; now: number }) {
  const texts = useTexts();
  const page = texts.workflowPage;
  const stats = computeRunStats(runs);
  const history = runs.slice(0, HISTORY_LENGTH).reverse();
  return (
    <section className="stats" aria-labelledby="stats-title">
      <h2 id="stats-title" className="visually-hidden">
        {page.statsTitle}
      </h2>
      <div className="stats__grid">
        <StatCard Icon={Activity} label={page.totalRuns} value={String(stats.total)}>
          {stats.failed > 0 && <span className="stat__note stat__note--danger">{page.failedRuns(stats.failed)}</span>}
        </StatCard>
        <StatCard
          Icon={CircleCheck}
          label={page.successRate}
          value={stats.successRate === undefined ? page.noValue : `${stats.successRate} %`}
        >
          {stats.successRate !== undefined && (
            <span className="stat__meter" aria-hidden="true">
              <span style={{ width: `${stats.successRate}%` }} />
            </span>
          )}
        </StatCard>
        <StatCard
          Icon={Clock}
          label={page.lastRun}
          value={
            stats.lastStartedAt === undefined
              ? page.noValue
              : formatRelative(stats.lastStartedAt, now, texts.application.locale)
          }
        />
        <StatCard
          Icon={Gauge}
          label={page.averageDuration}
          value={
            stats.averageDurationInMilliseconds === undefined
              ? page.noValue
              : formatDuration(stats.averageDurationInMilliseconds)
          }
        />
      </div>
      {history.length > 0 && (
        <div className="history" aria-hidden="true">
          <span className="history__label">{page.historyTitle(history.length)}</span>
          {history.map((run) => (
            <span key={run.id} className={`history__bar history__bar--${run.outcome}`}>
              <span
                title={page.historyItem(
                  formatDateAndTime(run.startedAt, texts.application.locale),
                  page.outcome[run.outcome],
                )}
              />
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

function StatCard({
  Icon,
  label,
  value,
  children,
}: {
  Icon: LucideIcon;
  label: string;
  value: string;
  children?: ReactNode;
}) {
  return (
    <div className="card stat">
      <span className="stat__icon" aria-hidden="true">
        <Icon size={18} />
      </span>
      <span className="stat__label">{label}</span>
      <span className="stat__value">{value}</span>
      {children}
    </div>
  );
}
