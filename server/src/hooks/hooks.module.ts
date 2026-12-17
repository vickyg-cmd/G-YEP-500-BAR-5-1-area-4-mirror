import { Module } from '@nestjs/common';
import { chooseRepository } from '../database/choose-repository.js';
import { EngineModule } from '../engine/engine.module.js';
import { NodesModule } from '../nodes/nodes.module.js';
import { OAuthModule } from '../oauth/oauth.module.js';
import { RunsModule } from '../runs/runs.module.js';
import { WorkflowsModule } from '../workflows/workflows.module.js';
import { HANDLED_EVENTS_REPOSITORY } from './handled-events.repository.js';
import { HookScheduler } from './hook-scheduler.js';
import {
  HOOK_SETTINGS,
  readHookSettingsFromEnvironment,
} from './hook-settings.js';
import { InMemoryHandledEventsRepository } from './in-memory-handled-events.repository.js';
import { PostgresHandledEventsRepository } from './postgres-handled-events.repository.js';

@Module({
  imports: [
    EngineModule,
    NodesModule,
    OAuthModule,
    RunsModule,
    WorkflowsModule,
  ],
  providers: [
    HookScheduler,
    { provide: HOOK_SETTINGS, useFactory: readHookSettingsFromEnvironment },
    chooseRepository(
      HANDLED_EVENTS_REPOSITORY,
      PostgresHandledEventsRepository,
      InMemoryHandledEventsRepository,
    ),
  ],
  exports: [HookScheduler],
})
export class HooksModule {}
