import { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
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
const PASSWORD = 'a password nobody should ever see';

let application: NestExpressApplication;

beforeEach(async () => {
  vi.stubEnv('WEB_CLIENT_ADDRESS', 'http://localhost:5173');
  application = await createApplication();
  await application.init();
});

afterEach(async () => {
  await application.close();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

function server() {
  return request(application.getHttpServer());
}

async function registerAndLogIn(): Promise<string> {
  await server()
    .post('/auth/register')
    .send({ email: EMAIL, password: PASSWORD })
    .expect(201);
  const login = await server()
    .post('/auth/login')
    .send({ email: EMAIL, password: PASSWORD })
    .expect(200);
  return (login.body as { token: string }).token;
}

describe('a session whose user no longer exists', () => {
  // SEC-GDPR and ENG-ADMIN: a deleted account must stop working at once,
  // the reason for opaque sessions in research 02.
  it('is refused with 401', async () => {
    const token = await registerAndLogIn();
    const users = application.get<UsersRepository>(USERS_REPOSITORY);
    vi.spyOn(users, 'findUserById').mockResolvedValue(undefined);

    const response = await server()
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
  });
});

describe('expired sessions', () => {
  it('are deleted at the next login', async () => {
    const oldToken = await registerAndLogIn();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.now() + 8 * 24 * 60 * 60 * 1000);

    await server()
      .post('/auth/login')
      .send({ email: EMAIL, password: PASSWORD })
      .expect(200);
    vi.useRealTimers();

    const sessions = application.get<SessionsRepository>(SESSIONS_REPOSITORY);
    expect(
      await sessions.findSessionByTokenHash(hashSessionToken(oldToken)),
    ).toBeUndefined();
  });
});

describe('an unexpected storage failure at register', () => {
  it('answers 500 without the details of the failure', async () => {
    const users = application.get<UsersRepository>(USERS_REPOSITORY);
    vi.spyOn(users, 'createUser').mockRejectedValue(
      new Error('connect ECONNREFUSED 10.0.0.5:5432'),
    );

    const response = await server()
      .post('/auth/register')
      .send({ email: EMAIL, password: PASSWORD });

    expect(response.status).toBe(500);
    expect(response.text).not.toContain('10.0.0.5');
  });
});

describe('the logs', () => {
  // Issue #60: the password is never logged in clear. Everything the server
  // writes during register, a failed login and a login is captured and searched.
  it('never contain the password or the session token', async () => {
    const written: string[] = [];
    const capture = (chunk: unknown) => {
      written.push(String(chunk));
      return true;
    };
    vi.spyOn(process.stdout, 'write').mockImplementation(capture);
    vi.spyOn(process.stderr, 'write').mockImplementation(capture);
    for (const level of ['log', 'info', 'warn', 'error', 'debug'] as const) {
      vi.spyOn(console, level).mockImplementation((...parts: unknown[]) => {
        written.push(parts.map(String).join(' '));
      });
    }

    await server()
      .post('/auth/login')
      .send({ email: EMAIL, password: PASSWORD })
      .expect(401);
    const token = await registerAndLogIn();
    await server()
      .post('/auth/register')
      .send({ email: EMAIL, password: PASSWORD })
      .expect(400);
    vi.restoreAllMocks();

    const logs = written.join('\n');
    expect(logs).not.toContain(PASSWORD);
    expect(logs).not.toContain(token);
  });
});
