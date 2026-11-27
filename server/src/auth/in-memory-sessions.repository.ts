import { Injectable } from '@nestjs/common';
import { Session, SessionsRepository } from './sessions.repository.js';

// Temporary: sessions are lost when the server stops.
// Replaced by the PostgreSQL version once the database (#56) is merged.
@Injectable()
export class InMemorySessionsRepository implements SessionsRepository {
  private readonly sessionsByTokenHash = new Map<string, Session>();

  saveSession(session: Session): Promise<void> {
    this.sessionsByTokenHash.set(session.tokenHash, session);
    return Promise.resolve();
  }

  findSessionByTokenHash(tokenHash: string): Promise<Session | undefined> {
    return Promise.resolve(this.sessionsByTokenHash.get(tokenHash));
  }

  deleteSession(tokenHash: string): Promise<void> {
    this.sessionsByTokenHash.delete(tokenHash);
    return Promise.resolve();
  }

  deleteExpiredSessions(now: Date): Promise<void> {
    for (const [tokenHash, session] of this.sessionsByTokenHash) {
      if (session.expiresAt <= now) {
        this.sessionsByTokenHash.delete(tokenHash);
      }
    }
    return Promise.resolve();
  }
}
