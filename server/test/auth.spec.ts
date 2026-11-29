import { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { PasswordHasher } from '../src/auth/password-hasher.js';
import { hashSessionToken } from '../src/auth/session-token.js';
import {
  SESSIONS_REPOSITORY,
  type SessionsRepository,
} from '../src/auth/sessions.repository.js';
import { createApplication } from '../src/create-application.js';
import {
  USERS_REPOSITORY,
  type UsersRepository,
} from '../src/users/users.repository.js';

const EMAIL = 'ana@example.com';
const PASSWORD = 'correct horse battery staple';

let application: NestExpressApplication;

beforeEach(async () => {
  vi.stubEnv('WEB_CLIENT_ADDRESS', 'http://localhost:5173');
  application = await createApplication();
  await application.init();
});

afterEach(async () => {
  await application.close();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

function server() {
  return request(application.getHttpServer());
}

function register(body: object) {
  return server().post('/auth/register').send(body);
}

function logIn(body: object) {
  return server().post('/auth/login').send(body);
}

async function registerAndLogIn(): Promise<string> {
  await register({ email: EMAIL, password: PASSWORD }).expect(201);
  const response = await logIn({ email: EMAIL, password: PASSWORD }).expect(
    200,
  );
  return (response.body as { token: string }).token;
}

function callProtectedRoute(authorization?: string) {
  const call = server().get('/auth/me');
  return authorization ? call.set('Authorization', authorization) : call;
}

describe('POST /auth/register', () => {
  it('creates the account and answers its id and email only', async () => {
    const response = await register({ email: EMAIL, password: PASSWORD });

    expect(response.status).toBe(201);
    expect(Object.keys(response.body as object).sort()).toEqual([
      'email',
      'id',
    ]);
    expect(response.body).toMatchObject({ email: EMAIL });
  });

  it('stores an argon2id hash with the OWASP settings, never the password', async () => {
    await register({ email: EMAIL, password: PASSWORD });

    const users = application.get<UsersRepository>(USERS_REPOSITORY);
    const user = await users.findUserByEmail(EMAIL);
    expect(user?.passwordHash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(user?.passwordHash).not.toContain(PASSWORD);
  });

  it('refuses an email that is already used, whatever its case', async () => {
    await register({ email: EMAIL, password: PASSWORD });

    const response = await register({
      email: '  ANA@Example.com ',
      password: PASSWORD,
    });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      message: 'Email already used',
      errors: [{ path: 'email', message: 'Email already used' }],
    });
  });

  it.each([
    ['a missing email', { password: PASSWORD }],
    ['a missing password', { email: EMAIL }],
    ['an empty body', {}],
    ['an email that is not an address', { email: 'ana', password: PASSWORD }],
    ['a password of 14 characters', { email: EMAIL, password: 'a'.repeat(14) }],
    // One of the 10 most common passwords (research 06).
    ['the password 12345678', { email: EMAIL, password: '12345678' }],
    [
      'a password of 129 characters',
      { email: EMAIL, password: 'a'.repeat(129) },
    ],
    ['a password that is not text', { email: EMAIL, password: 12345678 }],
    ['an unknown field', { email: EMAIL, password: PASSWORD, isAdmin: true }],
  ])('refuses %s with 400', async (_case, body) => {
    const response = await register(body);

    expect(response.status).toBe(400);
  });

  it('accepts a password of exactly 15 characters', async () => {
    const response = await register({ email: EMAIL, password: 'a'.repeat(15) });

    expect(response.status).toBe(201);
  });
});

describe('POST /auth/login', () => {
  beforeEach(async () => {
    await register({ email: EMAIL, password: PASSWORD }).expect(201);
  });

  // Research 01: without this, an unknown email is refused at once and a
  // stopwatch tells which emails have an account.
  it('verifies a hash even for an unknown email', async () => {
    const passwordHasher = application.get(PasswordHasher);
    const dummyVerification = vi.spyOn(
      passwordHasher,
      'spendTimeOfOneVerification',
    );

    await logIn({ email: 'nobody@example.com', password: PASSWORD });

    expect(dummyVerification).toHaveBeenCalledOnce();
  });

  it('answers a session token and its expiry date', async () => {
    const response = await logIn({ email: EMAIL, password: PASSWORD });

    expect(response.status).toBe(200);
    const body = response.body as { token: string; expiresAt: string };
    expect(body.token).toMatch(/^[\w-]{43}$/);
    expect(new Date(body.expiresAt).getTime()).toBeGreaterThan(Date.now());
  });

  it('accepts the email in another case', async () => {
    const response = await logIn({
      email: 'Ana@EXAMPLE.com',
      password: PASSWORD,
    });

    expect(response.status).toBe(200);
  });

  it('stores only the SHA-256 of the token', async () => {
    const response = await logIn({ email: EMAIL, password: PASSWORD });
    const { token } = response.body as { token: string };

    const sessions = application.get<SessionsRepository>(SESSIONS_REPOSITORY);
    expect(await sessions.findSessionByTokenHash(token)).toBeUndefined();
    expect(
      await sessions.findSessionByTokenHash(hashSessionToken(token)),
    ).toBeDefined();
  });

  it('gives a different token at each login', async () => {
    const first = await logIn({ email: EMAIL, password: PASSWORD });
    const second = await logIn({ email: EMAIL, password: PASSWORD });

    expect((first.body as { token: string }).token).not.toBe(
      (second.body as { token: string }).token,
    );
  });

  // Same status and message, so the answer does not tell which emails exist.
  it.each([
    ['a wrong password', { email: EMAIL, password: 'wrong password' }],
    ['an unknown email', { email: 'nobody@example.com', password: PASSWORD }],
  ])('refuses %s with the same 401', async (_case, body) => {
    const response = await logIn(body);

    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({
      message: 'Invalid email or password',
    });
  });

  it.each([
    ['a missing email', { password: PASSWORD }],
    ['a missing password', { email: EMAIL }],
    ['an empty password', { email: EMAIL, password: '' }],
    ['an unknown field', { email: EMAIL, password: PASSWORD, role: 'admin' }],
  ])('refuses %s with 400', async (_case, body) => {
    const response = await logIn(body);

    expect(response.status).toBe(400);
  });
});

describe('a protected route (GET /auth/me)', () => {
  it('answers the user with a valid token', async () => {
    const token = await registerAndLogIn();

    const response = await callProtectedRoute(`Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ email: EMAIL });
    expect(response.body).not.toHaveProperty('passwordHash');
  });

  it.each([
    ['no Authorization header', undefined],
    ['an unknown token', 'Bearer this-token-was-never-given'],
    ['no "Bearer" word', 'this-token-was-never-given'],
    ['"Bearer" without a token', 'Bearer '],
  ])('refuses %s with 401', async (_case, authorization) => {
    const response = await callProtectedRoute(authorization);

    expect(response.status).toBe(401);
  });

  it('refuses a token with one character changed', async () => {
    const token = await registerAndLogIn();
    const changed = (token[0] === 'A' ? 'B' : 'A') + token.slice(1);

    const response = await callProtectedRoute(`Bearer ${changed}`);

    expect(response.status).toBe(401);
  });

  it('refuses an expired token', async () => {
    const token = await registerAndLogIn();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.now() + 7 * 24 * 60 * 60 * 1000 + 1);

    const response = await callProtectedRoute(`Bearer ${token}`);

    expect(response.status).toBe(401);
  });
});

describe('POST /auth/logout', () => {
  it('makes the token stop working', async () => {
    const token = await registerAndLogIn();

    await server()
      .post('/auth/logout')
      .set('Authorization', `Bearer ${token}`)
      .expect(204);
    const response = await callProtectedRoute(`Bearer ${token}`);

    expect(response.status).toBe(401);
  });

  it('keeps the other sessions of the same user', async () => {
    const firstToken = await registerAndLogIn();
    const secondLogin = await logIn({ email: EMAIL, password: PASSWORD });
    const secondToken = (secondLogin.body as { token: string }).token;

    await server()
      .post('/auth/logout')
      .set('Authorization', `Bearer ${firstToken}`)
      .expect(204);
    const response = await callProtectedRoute(`Bearer ${secondToken}`);

    expect(response.status).toBe(200);
  });

  it('refuses a call without a token', async () => {
    const response = await server().post('/auth/logout');

    expect(response.status).toBe(401);
  });
});
