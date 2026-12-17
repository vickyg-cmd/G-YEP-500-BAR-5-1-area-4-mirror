import { Module } from '@nestjs/common';
import { HooksModule } from '../hooks/hooks.module.js';
import { HealthController } from './health.controller.js';
import { HealthService } from './health.service.js';

@Module({
  imports: [HooksModule],
  controllers: [HealthController],
  providers: [HealthService],
})
export class HealthModule {}
