/** The place of a token. Its bytes are refused anywhere else. */
export interface TokenPlace {
  userId: string;
  serviceId: string;
}

/** How tokens are written to the database (SEC-CRYPTO, #132). */
export interface TokenCipher {
  encrypt(text: string, place: TokenPlace): Buffer;
  /** Throws UnreadableTokenError if a byte was changed or the key is unknown. */
  decrypt(bytes: Buffer, place: TokenPlace): string;
  /** False for a token made with a previous key. */
  usesCurrentKey(bytes: Buffer): boolean;
}

export const TOKEN_CIPHER = Symbol('TokenCipher');

/** Says nothing of the bytes, so it can be logged. */
export class UnreadableTokenError extends Error {}
