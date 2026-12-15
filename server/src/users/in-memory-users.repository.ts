import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  EmailAlreadyUsedError,
  User,
  UsersRepository,
} from './users.repository.js';

// Used when DB_HOST is not set, as in the tests: users are lost when the
// server stops. With a database, PostgresUsersRepository is used.
@Injectable()
export class InMemoryUsersRepository implements UsersRepository {
  private readonly usersById = new Map<string, User>();

  createUser(email: string, passwordHash: string): Promise<User> {
    if (this.findUserWithEmail(email)) {
      return Promise.reject(new EmailAlreadyUsedError());
    }
    const user: User = {
      id: randomUUID(),
      email,
      passwordHash,
      createdAt: new Date(),
    };
    this.usersById.set(user.id, user);
    return Promise.resolve(user);
  }

  findUserByEmail(email: string): Promise<User | undefined> {
    return Promise.resolve(this.findUserWithEmail(email));
  }

  findUserById(id: string): Promise<User | undefined> {
    return Promise.resolve(this.usersById.get(id));
  }

  deleteUser(id: string): Promise<void> {
    this.usersById.delete(id);
    return Promise.resolve();
  }

  private findUserWithEmail(email: string): User | undefined {
    return [...this.usersById.values()].find((user) => user.email === email);
  }
}
