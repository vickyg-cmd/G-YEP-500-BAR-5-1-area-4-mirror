import { Injectable } from '@nestjs/common';
import {
  RunAlreadyFinishedError,
  type Run,
  type RunsRepository,
  type WorkflowRunsSummary,
} from './runs.repository.js';

@Injectable()
export class InMemoryRunsRepository implements RunsRepository {
  private runs: Run[] = [];

  saveRun(run: Run): Promise<void> {
    const existing = this.runs.findIndex((r) => r.id === run.id);
    if (existing !== -1) {
      if (this.runs[existing]!.outcome !== 'running') {
        return Promise.reject(new RunAlreadyFinishedError(run.id));
      }
      this.runs[existing] = structuredClone(run);
    } else {
      this.runs.push(structuredClone(run));
    }
    return Promise.resolve();
  }

  listRunsOfWorkflow(workflowId: string): Promise<Run[]> {
    const runs = this.runs
      .filter((run) => run.workflowId === workflowId)
      .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
    return Promise.resolve(structuredClone(runs));
  }

  summarizeRuns(): Promise<WorkflowRunsSummary[]> {
    const summaries = new Map<string, WorkflowRunsSummary>();
    for (const run of this.runs) {
      const summary = summaries.get(run.workflowId) ?? {
        workflowId: run.workflowId,
        running: 0,
        succeeded: 0,
        failed: 0,
        durationSeconds: 0,
      };
      summary[run.outcome] += 1;
      if (run.finishedAt) {
        summary.durationSeconds +=
          (run.finishedAt.getTime() - run.startedAt.getTime()) / 1000;
      }
      summaries.set(run.workflowId, summary);
    }
    return Promise.resolve(
      [...summaries.values()].sort((a, b) =>
        a.workflowId.localeCompare(b.workflowId),
      ),
    );
  }

  deleteRunsOfWorkflow(workflowId: string): Promise<void> {
    this.runs = this.runs.filter((run) => run.workflowId !== workflowId);
    return Promise.resolve();
  }

  deleteRunsStartedBefore(date: Date): Promise<number> {
    const before = this.runs.length;
    this.runs = this.runs.filter((run) => run.startedAt >= date);
    return Promise.resolve(before - this.runs.length);
  }
}
