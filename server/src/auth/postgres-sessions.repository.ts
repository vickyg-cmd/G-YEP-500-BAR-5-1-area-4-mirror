import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Session, SessionsRepository } from './sessions.repository.js';

interface SessionRow {
  token_hash: string;
  user_id: string;
  expires_at: Date;
}

// Sessions in the "sessions" table, so a restart of the server does not log
// everyone out. Only the hash of each token is stored (research 02).
@Injectable()
export class PostgresSessionsRepository implements SessionsRepository {
  constructor(private readonly database: DataSource) {}

  async saveSession(session: Session): Promise<void> {
    await this.database.query(
      `INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)`,
      [session.tokenHash, session.userId, session.expiresAt],
    );
  }

  async findSessionByTokenHash(
    tokenHash: string,
  ): Promise<Session | undefined> {
    const rows: SessionRow[] = await this.database.query(
      `SELECT token_hash, user_id, expires_at FROM sessions WHERE token_hash = $1`,
      [tokenHash],
    );
    const row = rows[0];
    return (
      row && {
        tokenHash: row.token_hash,
        userId: row.user_id,
        expiresAt: row.expires_at,
      }
    );
  }

  async deleteSession(tokenHash: string): Promise<void> {
    await this.database.query(`DELETE FROM sessions WHERE token_hash = $1`, [
      tokenHash,
    ]);
  }

  async deleteSessionsOfUser(userId: string): Promise<void> {
    await this.database.query(`DELETE FROM sessions WHERE user_id = $1`, [
      userId,
    ]);
  }

  async deleteExpiredSessions(now: Date): Promise<void> {
    await this.database.query(`DELETE FROM sessions WHERE expires_at <= $1`, [
      now,
    ]);
  }
}
