import type { Run } from './workflow-types.ts';

export interface RunStats {
  total: number;
  succeeded: number;
  failed: number;
  successRate?: number;
  averageDurationInMilliseconds?: number;
  lastStartedAt?: string;
}

export function durationOf(run: Run): number | undefined {
  if (!run.finishedAt) {
    return undefined;
  }
  return new Date(run.finishedAt).getTime() - new Date(run.startedAt).getTime();
}

export function computeRunStats(runs: Run[]): RunStats {
  const succeeded = runs.filter((run) => run.outcome === 'succeeded').length;
  const failed = runs.filter((run) => run.outcome === 'failed').length;
  const finished = succeeded + failed;
  const durations = runs
    .map(durationOf)
    .filter((duration): duration is number => duration !== undefined);
  const totalDuration = durations.reduce((sum, duration) => sum + duration, 0);
  return {
    total: runs.length,
    succeeded,
    failed,
    successRate: finished === 0 ? undefined : Math.round((succeeded / finished) * 100),
    averageDurationInMilliseconds:
      durations.length === 0 ? undefined : totalDuration / durations.length,
    lastStartedAt: runs[0]?.startedAt,
  };
}
