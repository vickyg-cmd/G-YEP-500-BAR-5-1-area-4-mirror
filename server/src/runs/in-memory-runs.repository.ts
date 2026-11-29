import { Injectable } from '@nestjs/common';
import type { Run, RunsRepository } from './runs.repository.js';

@Injectable()
export class InMemoryRunsRepository implements RunsRepository {
  private readonly runs: Run[] = [];

  saveRun(run: Run): Promise<void> {
    this.runs.push(structuredClone(run));
    return Promise.resolve();
  }

  listRunsOfWorkflow(workflowId: string): Promise<Run[]> {
    const runs = this.runs
      .filter((run) => run.workflowId === workflowId)
      .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
    return Promise.resolve(structuredClone(runs));
  }
}
