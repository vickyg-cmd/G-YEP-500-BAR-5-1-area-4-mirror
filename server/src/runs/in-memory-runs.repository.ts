import { Injectable } from '@nestjs/common';
import type { Run, RunsRepository } from './runs.repository.js';

@Injectable()
export class InMemoryRunsRepository implements RunsRepository {
  private readonly runs: Run[] = [];

  saveRun(run: Run): Promise<void> {
    const existing = this.runs.findIndex((r) => r.id === run.id);
    if (existing !== -1) {
      if (this.runs[existing]!.outcome !== 'running') {
        return Promise.reject(new Error(`Run ${run.id} is already finished`));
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
}
