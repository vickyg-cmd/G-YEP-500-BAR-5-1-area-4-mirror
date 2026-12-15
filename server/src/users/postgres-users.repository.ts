import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { isUniqueViolation } from '../database/postgres-errors.js';
import {
  EmailAlreadyUsedError,
  User,
  UsersRepository,
} from './users.repository.js';

interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  created_at: Date;
}

// Users in the "users" table (migration CreateUsers). Values always go in as
// $1, $2…, never inside the SQL text, so an email cannot change the query.
@Injectable()
export class PostgresUsersRepository implements UsersRepository {
  constructor(private readonly database: DataSource) {}

  async createUser(email: string, passwordHash: string): Promise<User> {
    try {
      const rows: UserRow[] = await this.database.query(
        `INSERT INTO users (email, password_hash) VALUES ($1, $2)
         RETURNING id, email, password_hash, created_at`,
        [email, passwordHash],
      );
      return toUser(rows[0]!);
    } catch (error) {
      // The UNIQUE constraint decides, so two sign-ups at the same time
      // with the same email cannot both succeed.
      if (isUniqueViolation(error)) {
        throw new EmailAlreadyUsedError();
      }
      throw error;
    }
  }

  async findUserByEmail(email: string): Promise<User | undefined> {
    const rows: UserRow[] = await this.database.query(
      `SELECT id, email, password_hash, created_at FROM users WHERE email = $1`,
      [email],
    );
    return rows[0] && toUser(rows[0]);
  }

  async findUserById(id: string): Promise<User | undefined> {
    const rows: UserRow[] = await this.database.query(
      `SELECT id, email, password_hash, created_at FROM users WHERE id = $1`,
      [id],
    );
    return rows[0] && toUser(rows[0]);
  }

  // Every table of a user's data follows (ON DELETE CASCADE).
  async deleteUser(id: string): Promise<void> {
    await this.database.query('DELETE FROM users WHERE id = $1', [id]);
  }
}

function toUser(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    createdAt: row.created_at,
  };
}
