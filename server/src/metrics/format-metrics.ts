import type { WorkflowRunsSummary } from '../runs/runs.repository.js';

interface Sample {
  labels?: string;
  value: number;
}

// The Prometheus text format, written by hand: four gauges do not need a library.
// Gauges, not counters: they are counted from the run records, and deleting a
// workflow removes its runs, so a value can go down.
export function formatMetrics(summaries: WorkflowRunsSummary[]): string {
  const total = (key: Exclude<keyof WorkflowRunsSummary, 'workflowId'>) =>
    summaries.reduce((sum, summary) => sum + summary[key], 0);
  const failed = total('failed');
  const finished = failed + total('succeeded');

  return [
    gauge('area_runs', 'Runs in the run records, by outcome.', [
      { labels: 'outcome="succeeded"', value: total('succeeded') },
      { labels: 'outcome="failed"', value: failed },
      { labels: 'outcome="running"', value: total('running') },
    ]),
    gauge(
      'area_run_failure_ratio',
      'Failed runs among the finished runs, 0 to 1.',
      [{ value: finished === 0 ? 0 : failed / finished }],
    ),
    gauge(
      'area_run_duration_seconds_average',
      'Average time of a finished run.',
      [{ value: finished === 0 ? 0 : total('durationSeconds') / finished }],
    ),
    // The id, never the name: this route is open and a name is the user's text.
    gauge(
      'area_workflow_failed_runs',
      'Failed runs of each workflow that has failed.',
      summaries
        .filter((summary) => summary.failed > 0)
        .map((summary) => ({
          labels: `workflow_id="${summary.workflowId}"`,
          value: summary.failed,
        })),
    ),
  ].join('');
}

function gauge(name: string, help: string, samples: Sample[]): string {
  const lines = samples.map(
    ({ labels, value }) => `${name}${labels ? `{${labels}}` : ''} ${value}\n`,
  );
  return `# HELP ${name} ${help}\n# TYPE ${name} gauge\n${lines.join('')}`;
}
