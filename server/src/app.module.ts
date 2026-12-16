import { Module } from '@nestjs/common';
import { AboutModule } from './about/about.module.js';
import { AccountModule } from './account/account.module.js';
import { AuthModule } from './auth/auth.module.js';
import { DatabaseModule } from './database/database.module.js';
import { EngineModule } from './engine/engine.module.js';
import { HealthModule } from './health/health.module.js';
import { HooksModule } from './hooks/hooks.module.js';
import { MetricsModule } from './metrics/metrics.module.js';
import { OAuthModule } from './oauth/oauth.module.js';
import { PingModule } from './ping/ping.module.js';
import { WorkflowsModule } from './workflows/workflows.module.js';

@Module({
  imports: [
    ...(process.env.DB_HOST ? [DatabaseModule] : []),
    AboutModule,
    AccountModule,
    AuthModule,
    EngineModule,
    HealthModule,
    HooksModule,
    MetricsModule,
    OAuthModule,
    PingModule,
    WorkflowsModule,
  ],
})
export class AppModule {}
