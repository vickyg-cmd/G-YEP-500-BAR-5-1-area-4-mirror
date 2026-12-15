import { randomBytes } from 'node:crypto';
import { Logger } from '@nestjs/common';
import { createApplication } from '../../src/create-application.js';
import { AesTokenCipher } from '../../src/oauth/aes-token-cipher.js';
import { createTokenCipher } from '../../src/oauth/create-token-cipher.js';
import { InMemoryServiceTokensRepository } from '../../src/oauth/in-memory-service-tokens.repository.js';
import {
  OAuthTokenService,
  ServiceNotConnectedError,
} from '../../src/oauth/oauth-token.service.js';
import {
  SERVICE_TOKENS_REPOSITORY,
  type ServiceTokensRepository,
} from '../../src/oauth/service-tokens.repository.js';
import { UnreadableTokenError } from '../../src/oauth/token-cipher.js';
import { TokenKeyRotation } from '../../src/oauth/token-key-rotation.js';

const SECRET = 'the-secret-token';
const PLACE = { userId: 'ana', serviceId: 'github' };

const newKey = () => randomBytes(32);

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('the token cipher', () => {
  it('gives back the token, and never writes the same bytes twice', () => {
    const cipher = new AesTokenCipher(newKey());
    const first = cipher.encrypt(SECRET, PLACE);

    expect(cipher.decrypt(first, PLACE)).toBe(SECRET);
    expect(first.includes(SECRET)).toBe(false);
    expect(cipher.encrypt(SECRET, PLACE).equals(first)).toBe(false);
  });

  it('refuses a token with any one byte changed, or cut short', () => {
    const cipher = new AesTokenCipher(newKey());
    const bytes = cipher.encrypt(SECRET, PLACE);

    for (let index = 0; index < bytes.length; index++) {
      const changed = Buffer.from(bytes);
      changed[index]! ^= 1;
      expect(() => cipher.decrypt(changed, PLACE)).toThrow(
        UnreadableTokenError,
      );
      expect(() => cipher.decrypt(bytes.subarray(0, index), PLACE)).toThrow(
        UnreadableTokenError,
      );
    }
  });

  it('refuses the token of another user or service', () => {
    const cipher = new AesTokenCipher(newKey());
    const bytes = cipher.encrypt(SECRET, PLACE);

    for (const other of [{ userId: 'bob' }, { serviceId: 'dropbox' }]) {
      expect(() => cipher.decrypt(bytes, { ...PLACE, ...other })).toThrow(
        UnreadableTokenError,
      );
    }
  });

  it('refuses a token that was not encrypted', () => {
    const plain = Buffer.from(
      JSON.stringify({ accessToken: SECRET.repeat(4) }),
    );

    expect(() => new AesTokenCipher(newKey()).decrypt(plain, PLACE)).toThrow(
      UnreadableTokenError,
    );
  });

  it('reads with a previous key, and refuses a key it does not have', () => {
    const [old, current] = [newKey(), newKey()];
    const bytes = new AesTokenCipher(old).encrypt(SECRET, PLACE);
    const rotated = new AesTokenCipher(current, [old]);

    expect(rotated.decrypt(bytes, PLACE)).toBe(SECRET);
    expect(rotated.usesCurrentKey(bytes)).toBe(false);
    expect(rotated.usesCurrentKey(rotated.encrypt(SECRET, PLACE))).toBe(true);
    expect(() => new AesTokenCipher(current).decrypt(bytes, PLACE)).toThrow(
      UnreadableTokenError,
    );
  });
});

describe('the encryption key', () => {
  it('is needed with a database, and only there', () => {
    vi.stubEnv('TOKEN_ENCRYPTION_KEY', '');
    vi.stubEnv('DB_HOST', '');
    expect(() => createTokenCipher()).not.toThrow();
    vi.stubEnv('DB_HOST', 'localhost');
    expect(() => createTokenCipher()).toThrow('TOKEN_ENCRYPTION_KEY');
  });

  it.each(['TOKEN_ENCRYPTION_KEY', 'TOKEN_ENCRYPTION_PREVIOUS_KEYS'])(
    'is refused when %s is wrong, without being shown',
    (name) => {
      vi.stubEnv('TOKEN_ENCRYPTION_KEY', newKey().toString('base64'));
      for (const wrong of [
        'change_me',
        randomBytes(16).toString('base64'),
        `${newKey().toString('base64')}!`,
      ]) {
        vi.stubEnv(name, wrong);
        let message = '';
        try {
          createTokenCipher();
        } catch (error) {
          message = (error as Error).message;
        }
        expect(message).toContain(name);
        expect(message).not.toContain(wrong);
      }
    },
  );

  it('can be changed: both settings are read', () => {
    const [old, current] = [newKey(), newKey()];
    const bytes = new AesTokenCipher(old).encrypt(SECRET, PLACE);
    vi.stubEnv('TOKEN_ENCRYPTION_KEY', current.toString('base64'));
    vi.stubEnv(
      'TOKEN_ENCRYPTION_PREVIOUS_KEYS',
      `${newKey().toString('base64')}, ${old.toString('base64')}`,
    );

    expect(createTokenCipher().decrypt(bytes, PLACE)).toBe(SECRET);
  });
});

describe('changing the key', () => {
  it('moves the tokens to the new key, and keeps those it cannot read', async () => {
    const logged: string[] = [];
    for (const level of ['log', 'warn'] as const) {
      vi.spyOn(Logger.prototype, level).mockImplementation((message) => {
        logged.push(String(message));
      });
    }
    const [old, current] = [newKey(), newKey()];
    const tokens = new InMemoryServiceTokensRepository();
    const lost = { ...PLACE, userId: 'bob' };
    const save = (place: typeof PLACE, key: Buffer) =>
      tokens.saveToken({
        ...place,
        encryptedToken: new AesTokenCipher(key).encrypt(SECRET, place),
        expiresAt: undefined,
      });
    await save(PLACE, old);
    await save(lost, newKey());
    const before = await tokens.findToken('bob', 'github');

    await new TokenKeyRotation(
      tokens,
      new AesTokenCipher(current, [old]),
    ).onApplicationBootstrap();

    const moved = await tokens.findToken('ana', 'github');
    expect(
      new AesTokenCipher(current).decrypt(moved!.encryptedToken, PLACE),
    ).toBe(SECRET);
    await expect(tokens.findToken('bob', 'github')).resolves.toEqual(before);
    expect(logged).toEqual([
      expect.stringContaining('1 tokens moved'),
      expect.stringContaining('1 tokens cannot be read'),
    ]);
  });
});

describe('the token service', () => {
  it('stores no readable token, and refuses one that was changed', async () => {
    vi.stubEnv('WEB_CLIENT_ADDRESS', 'http://localhost:5173');
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const application = await createApplication();
    await application.init();
    const service = application.get(OAuthTokenService);
    const tokens = application.get<ServiceTokensRepository>(
      SERVICE_TOKENS_REPOSITORY,
      { strict: false },
    );
    await service.saveToken('ana', 'github', {
      accessToken: SECRET,
      refreshToken: 'the-refresh-token',
      expiresAt: undefined,
    });

    const stored = (await tokens.findToken('ana', 'github'))!;
    expect(stored.encryptedToken.toString('latin1')).not.toMatch(
      /the-secret-token|the-refresh-token|accessToken/,
    );
    await expect(service.getToken('ana', 'github')).resolves.toBe(SECRET);

    stored.encryptedToken[stored.encryptedToken.length - 1]! ^= 1;
    await tokens.saveToken(stored);
    const refusal = service.getToken('ana', 'github');
    await expect(refusal).rejects.toBeInstanceOf(ServiceNotConnectedError);
    await expect(refusal).rejects.toThrow('connect it again');
    await application.close();
  });
});
