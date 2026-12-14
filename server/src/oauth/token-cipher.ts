import { Injectable, Logger } from '@nestjs/common';

/** How tokens are written to the database. SEC-CRYPTO (#132) provides the real one. */
export interface TokenCipher {
  encrypt(text: string): Buffer;
  /** Must throw if the bytes were changed. */
  decrypt(bytes: Buffer): string;
}

export const TOKEN_CIPHER = Symbol('TokenCipher');

// NOT ENCRYPTION. It only keeps the shape until #132 replaces it: whoever reads
// the database reads the tokens, so no real account must be connected before.
@Injectable()
export class PlainTextTokenCipher implements TokenCipher {
  constructor() {
    new Logger(PlainTextTokenCipher.name).warn(
      'Service tokens are NOT encrypted yet (#132): connect test accounts only',
    );
  }

  encrypt(text: string): Buffer {
    return Buffer.from(text, 'utf8');
  }

  decrypt(bytes: Buffer): string {
    return bytes.toString('utf8');
  }
}
