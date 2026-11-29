import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import {
  EmailAlreadyUsedError,
  USERS_REPOSITORY,
  type User,
  type UsersRepository,
} from '../users/users.repository.js';
import { invalidRequest } from '../errors/invalid-request.js';
import { PasswordHasher } from './password-hasher.js';
import {
  SESSIONS_REPOSITORY,
  type SessionsRepository,
} from './sessions.repository.js';
import {
  createSessionToken,
  hashSessionToken,
  SESSION_LIFETIME_IN_MILLISECONDS,
} from './session-token.js';

/** What the server shows of a user: never the password hash. */
export interface PublicUser {
  id: string;
  email: string;
}

export interface CreatedSession {
  token: string;
  expiresAt: Date;
}

// Same message for an unknown email and a wrong password, so the answer does
// not tell which emails have an account (research 01).
const INVALID_CREDENTIALS = 'Invalid email or password';

@Injectable()
export class AuthService {
  constructor(
    @Inject(USERS_REPOSITORY) private readonly users: UsersRepository,
    @Inject(SESSIONS_REPOSITORY) private readonly sessions: SessionsRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async register(email: string, password: string): Promise<PublicUser> {
    const passwordHash = await this.passwordHasher.hashPassword(password);
    try {
      return toPublicUser(await this.users.createUser(email, passwordHash));
    } catch (error) {
      if (error instanceof EmailAlreadyUsedError) {
        // With the field, so the register form shows it next to the email.
        throw invalidRequest(error.message, [
          { path: 'email', message: error.message },
        ]);
      }
      throw error;
    }
  }

  async logIn(email: string, password: string): Promise<CreatedSession> {
    const user = await this.users.findUserByEmail(email);
    // An unknown email still costs one verification, so it takes as long to refuse.
    const isPasswordCorrect = user
      ? await this.passwordHasher.isPasswordCorrect(user.passwordHash, password)
      : await this.passwordHasher.spendTimeOfOneVerification(password);
    if (!user || !isPasswordCorrect) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    const now = new Date();
    await this.sessions.deleteExpiredSessions(now);
    const token = createSessionToken();
    const expiresAt = new Date(
      now.getTime() + SESSION_LIFETIME_IN_MILLISECONDS,
    );
    await this.sessions.saveSession({
      tokenHash: hashSessionToken(token),
      userId: user.id,
      expiresAt,
    });
    return { token, expiresAt };
  }

  /** The user who owns this token, or undefined if it is unknown or expired. */
  async findUserBySessionToken(token: string): Promise<PublicUser | undefined> {
    const session = await this.sessions.findSessionByTokenHash(
      hashSessionToken(token),
    );
    if (!session || session.expiresAt <= new Date()) {
      return undefined;
    }
    const user = await this.users.findUserById(session.userId);
    return user && toPublicUser(user);
  }

  async logOut(token: string): Promise<void> {
    await this.sessions.deleteSession(hashSessionToken(token));
  }
}

function toPublicUser(user: User): PublicUser {
  return { id: user.id, email: user.email };
}
