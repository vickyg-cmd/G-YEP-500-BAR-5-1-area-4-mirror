import { Module } from '@nestjs/common';
import { chooseRepository } from '../database/choose-repository.js';
import { InMemoryRunsRepository } from './in-memory-runs.repository.js';
import { PostgresRunsRepository } from './postgres-runs.repository.js';
import { RUNS_REPOSITORY } from './runs.repository.js';

@Module({
  providers: [
    chooseRepository(
      RUNS_REPOSITORY,
      PostgresRunsRepository,
      InMemoryRunsRepository,
    ),
  ],
  exports: [RUNS_REPOSITORY],
})
export class RunsModule {}
