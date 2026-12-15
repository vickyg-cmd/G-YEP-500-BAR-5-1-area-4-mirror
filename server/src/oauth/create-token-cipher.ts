import { randomBytes } from 'node:crypto';
import { readRequiredEnvironmentVariable } from '../environment/read-required-environment-variable.js';
import { AesTokenCipher, KEY_BYTES } from './aes-token-cipher.js';

const KEY = 'TOKEN_ENCRYPTION_KEY';
const PREVIOUS_KEYS = 'TOKEN_ENCRYPTION_PREVIOUS_KEYS';

/** The server does not start with a database and no key. */
export function createTokenCipher(): AesTokenCipher {
  if (!process.env.DB_HOST && !process.env[KEY]) {
    // In memory (chooseRepository): the tokens do not outlive the server.
    return new AesTokenCipher(randomBytes(KEY_BYTES));
  }
  return new AesTokenCipher(
    readKey(KEY, readRequiredEnvironmentVariable(KEY)),
    (process.env[PREVIOUS_KEYS] ?? '')
      .split(',')
      .map((text) => text.trim())
      .filter(Boolean)
      .map((text) => readKey(PREVIOUS_KEYS, text)),
  );
}

// Node ignores what is not base64, so a mistake in the key is refused here.
// The message never holds the value.
function readKey(name: string, text: string): Buffer {
  const key = Buffer.from(text, 'base64');
  if (key.length !== KEY_BYTES || key.toString('base64') !== text) {
    throw new Error(
      `${name} must hold ${KEY_BYTES} bytes in base64: make one with "openssl rand -base64 ${KEY_BYTES}"`,
    );
  }
  return key;
}
