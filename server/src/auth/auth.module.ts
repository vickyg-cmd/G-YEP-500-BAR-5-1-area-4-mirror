import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { InMemorySessionsRepository } from './in-memory-sessions.repository.js';
import { PasswordHasher } from './password-hasher.js';
import { SessionGuard } from './session.guard.js';
import { SESSIONS_REPOSITORY } from './sessions.repository.js';

@Module({
  imports: [UsersModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    PasswordHasher,
    { provide: SESSIONS_REPOSITORY, useClass: InMemorySessionsRepository },
    // The guard protects every route of the application, not only these.
    { provide: APP_GUARD, useClass: SessionGuard },
  ],
})
export class AuthModule {}
