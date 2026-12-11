import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  RunAlreadyFinishedError,
  type Run,
  type RunCondition,
  type RunNode,
  type RunsRepository,
  type WorkflowRunsSummary,
} from './runs.repository.js';

interface RunRow {
  id: string;
  workflow_id: string;
  started_at: Date;
  finished_at: Date | null;
  outcome: Run['outcome'];
  nodes: RunNode[];
  condition: RunCondition | null;
}

// pg gives COUNT and SUM back as text.
interface SummaryRow {
  workflow_id: string;
  running: string;
  succeeded: string;
  failed: string;
  duration_seconds: string;
}

@Injectable()
export class PostgresRunsRepository implements RunsRepository {
  constructor(private readonly database: DataSource) {}

  async saveRun(run: Run): Promise<void> {
    // One statement: a finished run is never overwritten, even by two saves at once.
    const saved: unknown[] = await this.database.query(
      `INSERT INTO runs (id, workflow_id, started_at, finished_at, outcome, nodes, condition)
       VALUES ($1, $2, $3, $4, $5, $6::json, $7::json)
       ON CONFLICT (id) DO UPDATE
         SET finished_at = EXCLUDED.finished_at, outcome = EXCLUDED.outcome,
             nodes = EXCLUDED.nodes, condition = EXCLUDED.condition
         WHERE runs.outcome = 'running'
       RETURNING id`,
      [
        run.id,
        run.workflowId,
        run.startedAt,
        run.finishedAt ?? null,
        run.outcome,
        JSON.stringify(run.nodes),
        run.condition ? JSON.stringify(run.condition) : null,
      ],
    );
    if (saved.length === 0) {
      throw new RunAlreadyFinishedError(run.id);
    }
  }

  async listRunsOfWorkflow(workflowId: string): Promise<Run[]> {
    const rows: RunRow[] = await this.database.query(
      `SELECT id, workflow_id, started_at, finished_at, outcome, nodes, condition
       FROM runs WHERE workflow_id = $1 ORDER BY started_at DESC, id`,
      [workflowId],
    );
    return rows.map(toRun);
  }

  async summarizeRuns(): Promise<WorkflowRunsSummary[]> {
    const rows: SummaryRow[] = await this.database.query(
      `SELECT workflow_id,
              COUNT(*) FILTER (WHERE outcome = 'running') AS running,
              COUNT(*) FILTER (WHERE outcome = 'succeeded') AS succeeded,
              COUNT(*) FILTER (WHERE outcome = 'failed') AS failed,
              COALESCE(SUM(EXTRACT(EPOCH FROM finished_at - started_at)), 0) AS duration_seconds
       FROM runs GROUP BY workflow_id ORDER BY workflow_id`,
    );
    return rows.map((row) => ({
      workflowId: row.workflow_id,
      running: Number(row.running),
      succeeded: Number(row.succeeded),
      failed: Number(row.failed),
      durationSeconds: Number(row.duration_seconds),
    }));
  }

  async deleteRunsOfWorkflow(workflowId: string): Promise<void> {
    await this.database.query('DELETE FROM runs WHERE workflow_id = $1', [
      workflowId,
    ]);
  }

  async deleteRunsStartedBefore(date: Date): Promise<number> {
    const rows: { count: string }[] = await this.database.query(
      `WITH deleted AS (DELETE FROM runs WHERE started_at < $1 RETURNING 1)
       SELECT count(*) AS count FROM deleted`,
      [date],
    );
    return Number(rows[0]!.count);
  }
}

function toRun(row: RunRow): Run {
  return {
    id: row.id,
    workflowId: row.workflow_id,
    startedAt: row.started_at,
    finishedAt: row.finished_at ?? undefined,
    outcome: row.outcome,
    nodes: row.nodes,
    ...(row.condition ? { condition: row.condition } : {}),
  };
}
