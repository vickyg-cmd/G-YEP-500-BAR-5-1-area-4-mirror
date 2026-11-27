import { Module } from '@nestjs/common';
import { RunsModule } from '../runs/runs.module.js';
import { InMemoryWorkflowsRepository } from './in-memory-workflows.repository.js';
import { INTERIM_NODE_CATALOGUE, NODE_CATALOGUE } from './node-catalogue.js';
import { WorkflowsController } from './workflows.controller.js';
import { WORKFLOWS_REPOSITORY } from './workflows.repository.js';
import { WorkflowsService } from './workflows.service.js';

@Module({
  imports: [RunsModule],
  controllers: [WorkflowsController],
  providers: [
    WorkflowsService,
    { provide: WORKFLOWS_REPOSITORY, useClass: InMemoryWorkflowsRepository },
    { provide: NODE_CATALOGUE, useValue: INTERIM_NODE_CATALOGUE },
  ],
})
export class WorkflowsModule {}
