import { Module } from '@nestjs/common';
import { InMemoryRunsRepository } from './in-memory-runs.repository.js';
import { RUNS_REPOSITORY } from './runs.repository.js';

@Module({
  providers: [{ provide: RUNS_REPOSITORY, useClass: InMemoryRunsRepository }],
  exports: [RUNS_REPOSITORY],
})
export class RunsModule {}
