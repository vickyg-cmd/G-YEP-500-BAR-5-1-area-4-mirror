import { createHash, randomBytes } from 'node:crypto';

// Opaque session token, chosen in docs/research/02-session-token.md.
// The client keeps the token. The server only keeps its SHA-256, so a copy of
// the database does not give working tokens.
// SHA-256 is enough here, unlike for passwords: 32 random bytes cannot be guessed.

export const SESSION_LIFETIME_IN_MILLISECONDS = 7 * 24 * 60 * 60 * 1000;

export function createSessionToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
