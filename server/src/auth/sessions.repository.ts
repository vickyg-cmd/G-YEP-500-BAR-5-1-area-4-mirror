export interface Session {
  /** SHA-256 of the token. The token itself is never stored. */
  tokenHash: string;
  userId: string;
  expiresAt: Date;
}

// Where sessions are stored. Same idea as UsersRepository: PostgreSQL, or
// memory when there is no database (src/database/choose-repository.ts).
export interface SessionsRepository {
  saveSession(session: Session): Promise<void>;
  findSessionByTokenHash(tokenHash: string): Promise<Session | undefined>;
  deleteSession(tokenHash: string): Promise<void>;
  deleteSessionsOfUser(userId: string): Promise<void>;
  deleteExpiredSessions(now: Date): Promise<void>;
}

export const SESSIONS_REPOSITORY = Symbol('SessionsRepository');
