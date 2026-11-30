import { Module } from '@nestjs/common';
import { chooseRepository } from '../database/choose-repository.js';
import { InMemoryUsersRepository } from './in-memory-users.repository.js';
import { PostgresUsersRepository } from './postgres-users.repository.js';
import { USERS_REPOSITORY } from './users.repository.js';

@Module({
  providers: [
    chooseRepository(
      USERS_REPOSITORY,
      PostgresUsersRepository,
      InMemoryUsersRepository,
    ),
  ],
  exports: [USERS_REPOSITORY],
})
export class UsersModule {}
