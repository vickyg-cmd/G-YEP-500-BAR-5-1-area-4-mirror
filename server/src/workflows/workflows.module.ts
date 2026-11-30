import { Module } from '@nestjs/common';
import { chooseRepository } from '../database/choose-repository.js';
import { NodesModule } from '../nodes/nodes.module.js';
import { RunsModule } from '../runs/runs.module.js';
import { InMemoryWorkflowsRepository } from './in-memory-workflows.repository.js';
import { PostgresWorkflowsRepository } from './postgres-workflows.repository.js';
import { WorkflowsController } from './workflows.controller.js';
import { WORKFLOWS_REPOSITORY } from './workflows.repository.js';
import { WorkflowsService } from './workflows.service.js';

@Module({
  imports: [NodesModule, RunsModule],
  controllers: [WorkflowsController],
  providers: [
    WorkflowsService,
    chooseRepository(
      WORKFLOWS_REPOSITORY,
      PostgresWorkflowsRepository,
      InMemoryWorkflowsRepository,
    ),
  ],
  exports: [WORKFLOWS_REPOSITORY],
})
export class WorkflowsModule {}
