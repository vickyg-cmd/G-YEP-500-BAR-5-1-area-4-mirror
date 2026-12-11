import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createApplication } from '../../src/create-application.js';
import { formatMetrics } from '../../src/metrics/format-metrics.js';
import {
  RUNS_REPOSITORY,
  type RunsRepository,
} from '../../src/runs/runs.repository.js';

describe('formatMetrics', () => {
  it('answers zeros, not NaN, when there is no run', () => {
    const text = formatMetrics([]);

    expect(text).toContain('area_runs{outcome="failed"} 0\n');
    expect(text).toContain('area_run_failure_ratio 0\n');
    expect(text).toContain('area_run_duration_seconds_average 0\n');
    expect(text).not.toContain('workflow_id');
  });

  it('adds the workflows up and ignores running runs in the ratio and average', () => {
    const text = formatMetrics([
      {
        workflowId: 'a',
        running: 5,
        succeeded: 3,
        failed: 0,
        durationSeconds: 3,
      },
      {
        workflowId: 'b',
        running: 0,
        succeeded: 0,
        failed: 1,
        durationSeconds: 5,
      },
    ]);

    expect(text).toContain('area_runs{outcome="succeeded"} 3\n');
    expect(text).toContain('area_runs{outcome="running"} 5\n');
    expect(text).toContain('area_run_failure_ratio 0.25\n');
    expect(text).toContain('area_run_duration_seconds_average 2\n');
    expect(text).toContain('area_workflow_failed_runs{workflow_id="b"} 1\n');
    expect(text).not.toContain('workflow_id="a"');
  });
});

describe('GET /metrics', () => {
  let application: NestExpressApplication;
  let runs: RunsRepository;

  beforeEach(async () => {
    vi.stubEnv('WEB_CLIENT_ADDRESS', 'http://localhost:5173');
    application = await createApplication();
    await application.init();
    runs = application.get<RunsRepository>(RUNS_REPOSITORY, { strict: false });
  });

  afterEach(async () => {
    await application.close();
    vi.unstubAllEnvs();
  });

  it('answers without a session, in the Prometheus text format', async () => {
    await runs.saveRun({
      id: 'run-1',
      workflowId: 'wf-1',
      startedAt: new Date('2026-12-01T10:00:00Z'),
      finishedAt: new Date('2026-12-01T10:00:02Z'),
      outcome: 'failed',
      nodes: [],
    });

    const answer = await request(application.getHttpServer()).get('/metrics');

    expect(answer.status).toBe(200);
    expect(answer.headers['content-type']).toContain('text/plain');
    expect(answer.text).toContain('# TYPE area_runs gauge');
    expect(answer.text).toContain('area_runs{outcome="failed"} 1');
    expect(answer.text).toContain('area_run_duration_seconds_average 2');
  });

  it('answers 503 within a second, without details, when the records hang', async () => {
    vi.spyOn(runs, 'summarizeRuns').mockReturnValue(new Promise(() => {}));
    const before = Date.now();

    const answer = await request(application.getHttpServer()).get('/metrics');

    expect(answer.status).toBe(503);
    expect(Date.now() - before).toBeLessThan(1000);
    expect(answer.body.message).toBe('The metrics cannot be read');
  });
});
