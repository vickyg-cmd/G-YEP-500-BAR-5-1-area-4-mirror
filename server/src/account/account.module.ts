import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { OAuthModule } from '../oauth/oauth.module.js';
import { RunsModule } from '../runs/runs.module.js';
import { UsersModule } from '../users/users.module.js';
import { WorkflowsModule } from '../workflows/workflows.module.js';
import { AccountController } from './account.controller.js';
import { AccountService } from './account.service.js';
import { DataRetention } from './data-retention.js';

@Module({
  imports: [AuthModule, OAuthModule, RunsModule, UsersModule, WorkflowsModule],
  controllers: [AccountController],
  providers: [AccountService, DataRetention],
})
export class AccountModule {}
