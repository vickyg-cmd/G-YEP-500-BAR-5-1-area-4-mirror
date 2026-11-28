import { Module } from '@nestjs/common';
import { AboutModule } from './about/about.module.js';
import { AuthModule } from './auth/auth.module.js';
import { EngineModule } from './engine/engine.module.js';
import { PingModule } from './ping/ping.module.js';
import { WorkflowsModule } from './workflows/workflows.module.js';

@Module({
  imports: [AboutModule, AuthModule, EngineModule, PingModule, WorkflowsModule],
})
export class AppModule {}
