import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'node:crypto';
import {
  UnreadableTokenError,
  type TokenCipher,
  type TokenPlace,
} from './token-cipher.js';

const ALGORITHM = 'aes-256-gcm';
export const KEY_BYTES = 32;

// What is stored: version, key id, nonce, tag, then the encrypted text.
const VERSION = 1;
const KEY_ID_BYTES = 4;
const NONCE_BYTES = 12;
const TAG_BYTES = 16;
const NONCE_START = 1 + KEY_ID_BYTES;
const TAG_START = NONCE_START + NONCE_BYTES;
const TEXT_START = TAG_START + TAG_BYTES;

/**
 * AES-256-GCM: hides the token, and notices any change. The first key
 * encrypts; the others only read what was written before a rotation.
 */
export class AesTokenCipher implements TokenCipher {
  private readonly currentKeyId: Buffer;
  private readonly keys = new Map<string, Buffer>();

  constructor(
    private readonly currentKey: Buffer,
    previousKeys: readonly Buffer[] = [],
  ) {
    this.currentKeyId = keyId(currentKey);
    for (const key of [...previousKeys, currentKey]) {
      this.keys.set(keyId(key).toString('hex'), key);
    }
  }

  encrypt(text: string, place: TokenPlace): Buffer {
    const header = Buffer.concat([Buffer.from([VERSION]), this.currentKeyId]);
    // A new one each time: GCM is broken if a key uses the same one twice.
    const nonce = randomBytes(NONCE_BYTES);
    const cipher = createCipheriv(ALGORITHM, this.currentKey, nonce, {
      authTagLength: TAG_BYTES,
    });
    cipher.setAAD(authenticated(header, place));
    const encrypted = Buffer.concat([
      cipher.update(text, 'utf8'),
      cipher.final(),
    ]);
    return Buffer.concat([header, nonce, cipher.getAuthTag(), encrypted]);
  }

  decrypt(bytes: Buffer, place: TokenPlace): string {
    if (bytes.length < TEXT_START || bytes[0] !== VERSION) {
      throw new UnreadableTokenError('not an encrypted token');
    }
    const key = this.keys.get(readKeyId(bytes).toString('hex'));
    if (!key) {
      throw new UnreadableTokenError('encrypted with a key we do not have');
    }
    const decipher = createDecipheriv(
      ALGORITHM,
      key,
      bytes.subarray(NONCE_START, TAG_START),
      { authTagLength: TAG_BYTES },
    );
    decipher.setAAD(authenticated(bytes.subarray(0, NONCE_START), place));
    decipher.setAuthTag(bytes.subarray(TAG_START, TEXT_START));
    try {
      return Buffer.concat([
        decipher.update(bytes.subarray(TEXT_START)),
        decipher.final(),
      ]).toString('utf8');
    } catch {
      throw new UnreadableTokenError('changed since it was saved');
    }
  }

  usesCurrentKey(bytes: Buffer): boolean {
    return bytes[0] === VERSION && readKeyId(bytes).equals(this.currentKeyId);
  }
}

// Tells which key was used. It says nothing useful about a random key.
function keyId(key: Buffer): Buffer {
  return createHash('sha256').update(key).digest().subarray(0, KEY_ID_BYTES);
}

function readKeyId(bytes: Buffer): Buffer {
  return bytes.subarray(1, NONCE_START);
}

// Not hidden, but checked with the tag: somebody who can write in the database
// cannot give the token of one user to another.
function authenticated(header: Buffer, place: TokenPlace): Buffer {
  return Buffer.concat([
    header,
    Buffer.from(JSON.stringify([place.userId, place.serviceId])),
  ]);
}
