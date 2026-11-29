import { Module } from '@nestjs/common';
import { NodesModule } from '../nodes/nodes.module.js';
import { RunsModule } from '../runs/runs.module.js';
import { InMemoryWorkflowsRepository } from './in-memory-workflows.repository.js';
import { WorkflowsController } from './workflows.controller.js';
import { WORKFLOWS_REPOSITORY } from './workflows.repository.js';
import { WorkflowsService } from './workflows.service.js';

@Module({
  imports: [NodesModule, RunsModule],
  controllers: [WorkflowsController],
  providers: [
    WorkflowsService,
    { provide: WORKFLOWS_REPOSITORY, useClass: InMemoryWorkflowsRepository },
  ],
  exports: [WORKFLOWS_REPOSITORY],
})
export class WorkflowsModule {}
