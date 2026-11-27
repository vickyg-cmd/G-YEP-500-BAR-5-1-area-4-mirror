import { Injectable } from '@nestjs/common';
import type { Run, RunsRepository } from './runs.repository.js';

// Temporary: nothing writes runs until the engine (#64) and run records (#67)
// are merged, so every workflow has an empty history for now.
@Injectable()
export class InMemoryRunsRepository implements RunsRepository {
  private readonly runs: Run[] = [];

  listRunsOfWorkflow(workflowId: string): Promise<Run[]> {
    const runs = this.runs
      .filter((run) => run.workflowId === workflowId)
      .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
    return Promise.resolve(structuredClone(runs));
  }
}
