import { Module } from '@nestjs/common';
import { HooksModule } from '../hooks/hooks.module.js';
import { OAUTH_PROVIDERS } from '../oauth/oauth-providers.js';
import { HealthController } from './health.controller.js';
import { HEALTH_PROVIDERS, HealthService } from './health.service.js';

@Module({
  imports: [HooksModule],
  controllers: [HealthController],
  providers: [
    HealthService,
    { provide: HEALTH_PROVIDERS, useValue: OAUTH_PROVIDERS },
  ],
})
export class HealthModule {}
