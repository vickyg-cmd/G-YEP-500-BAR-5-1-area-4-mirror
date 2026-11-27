import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { PingModule } from './ping/ping.module.js';
import { WorkflowsModule } from './workflows/workflows.module.js';

@Module({
  imports: [AuthModule, PingModule, WorkflowsModule],
})
export class AppModule {}
