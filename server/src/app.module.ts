import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { DatabaseModule } from './database/database.module.js';
import { PingModule } from './ping/ping.module.js';
import { WorkflowsModule } from './workflows/workflows.module.js';

@Module({
  imports: [
    ...(process.env.DB_HOST ? [DatabaseModule] : []),
    AuthModule,
    PingModule,
    WorkflowsModule,
  ],
})
export class AppModule {}
