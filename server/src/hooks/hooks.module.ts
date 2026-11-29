import { Module } from '@nestjs/common';
import { EngineModule } from '../engine/engine.module.js';
import { NodesModule } from '../nodes/nodes.module.js';
import { RunsModule } from '../runs/runs.module.js';
import { WorkflowsModule } from '../workflows/workflows.module.js';
import { HANDLED_EVENTS_REPOSITORY } from './handled-events.repository.js';
import { HookScheduler } from './hook-scheduler.js';
import { InMemoryHandledEventsRepository } from './in-memory-handled-events.repository.js';

@Module({
  imports: [EngineModule, NodesModule, RunsModule, WorkflowsModule],
  providers: [
    HookScheduler,
    {
      provide: HANDLED_EVENTS_REPOSITORY,
      useClass: InMemoryHandledEventsRepository,
    },
  ],
})
export class HooksModule {}
