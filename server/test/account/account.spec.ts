import { Logger } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { DataRetention } from '../../src/account/data-retention.js';
import { createApplication } from '../../src/create-application.js';
import { OAuthTokenService } from '../../src/oauth/oauth-token.service.js';
import {
  RUNS_REPOSITORY,
  type RunsRepository,
} from '../../src/runs/runs.repository.js';

// No real provider: fetch is replaced, so these tests only check our side.

const PASSWORD = 'a long enough passphrase';
const TOKEN = 'secret-access';

let application: NestExpressApplication;
let providerFetch: ReturnType<typeof vi.fn>;
let logged: string[];

const http = () => request(application.getHttpServer());

async function logIn(email: string) {
  const { body: user } = await http()
    .post('/auth/register')
    .send({ email, password: PASSWORD });
  const { body: session } = await http()
    .post('/auth/login')
    .send({ email, password: PASSWORD });
  return {
    id: user.id as string,
    auth: { Authorization: `Bearer ${session.token}` },
  };
}

type User = Awaited<ReturnType<typeof logIn>>;

/** A workflow with one run. Answers its id. */
async function createWorkflow(user: User, startedAt = new Date()) {
  const { body } = await http()
    .post('/workflows')
    .set(user.auth)
    .send({
      name: 'Mine',
      definition: {
        trigger: {
          id: 'trigger',
          type: 'timer.every_minutes',
          params: { minutes: '5' },
        },
        steps: [
          { id: 'task', type: 'todoist.create_task', params: { content: 'x' } },
        ],
      },
    });
  await addRun(body.id as string, startedAt);
  return body.id as string;
}

const runs = () => application.get<RunsRepository>(RUNS_REPOSITORY);

const addRun = (workflowId: string, startedAt: Date) =>
  runs().saveRun({
    id: crypto.randomUUID(),
    workflowId,
    startedAt,
    finishedAt: startedAt,
    outcome: 'succeeded',
    nodes: [],
  });

const connect = (user: User, service: string, expiresAt?: Date) =>
  application.get(OAuthTokenService).saveToken(user.id, service, {
    accessToken: TOKEN,
    refreshToken: 'secret-refresh',
    expiresAt,
  });

beforeEach(async () => {
  vi.stubEnv('WEB_CLIENT_ADDRESS', 'http://localhost:5173');
  for (const service of ['GITHUB', 'DROPBOX', 'NOTION', 'TODOIST']) {
    vi.stubEnv(`${service}_CLIENT_ID`, 'client-id');
    vi.stubEnv(`${service}_CLIENT_SECRET`, 'client-secret');
  }
  providerFetch = vi.fn(() => Promise.resolve(new Response('{}')));
  vi.stubGlobal('fetch', providerFetch);
  logged = [];
  for (const level of ['log', 'warn', 'error', 'debug'] as const) {
    vi.spyOn(Logger.prototype, level).mockImplementation((...parts) => {
      logged.push(parts.map(String).join(' '));
    });
  }
  application = await createApplication();
  await application.init();
});

afterEach(async () => {
  await application.close();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('GET /auth/me/export', () => {
  it('needs a session', async () => {
    expect((await http().get('/auth/me/export')).status).toBe(401);
  });

  it('gives everything we hold, as a file that is not cached', async () => {
    const ana = await logIn('ana@example.com');
    const workflowId = await createWorkflow(ana);
    await connect(ana, 'github');

    const answer = await http().get('/auth/me/export').set(ana.auth);

    expect(answer.status).toBe(200);
    expect(answer.headers['content-disposition']).toContain('attachment');
    expect(answer.headers['cache-control']).toBe('no-store');
    expect(answer.body).toMatchObject({
      account: { id: ana.id, email: 'ana@example.com' },
      connectedServices: ['github'],
      workflows: [
        {
          id: workflowId,
          definition: { trigger: { type: 'timer.every_minutes' } },
          runs: [{ outcome: 'succeeded' }],
        },
      ],
    });
    expect(answer.body.account.createdAt).toBeDefined();
  });

  it('holds no secret, and nothing of another user', async () => {
    const ana = await logIn('ana@example.com');
    const bob = await logIn('bob@example.com');
    const bobsWorkflow = await createWorkflow(bob);
    await connect(ana, 'github');

    const { text } = await http().get('/auth/me/export').set(ana.auth);

    for (const hidden of [
      TOKEN,
      'secret-refresh',
      'argon2',
      ana.auth.Authorization.slice('Bearer '.length),
      'bob@example.com',
      bobsWorkflow,
    ]) {
      expect(text).not.toContain(hidden);
    }
  });
});

describe('DELETE /auth/me', () => {
  it('needs a session', async () => {
    expect((await http().delete('/auth/me')).status).toBe(401);
  });

  it('deletes the account, its sessions, workflows, runs and tokens', async () => {
    const ana = await logIn('ana@example.com');
    const workflowId = await createWorkflow(ana);
    await connect(ana, 'github');

    const answer = await http().delete('/auth/me').set(ana.auth);

    expect(answer.status).toBe(200);
    expect(answer.body).toEqual({ notRevoked: [] });
    expect((await http().get('/auth/me').set(ana.auth)).status).toBe(401);
    const login = await http()
      .post('/auth/login')
      .send({ email: 'ana@example.com', password: PASSWORD });
    expect(login.status).toBe(401);
    await expect(runs().listRunsOfWorkflow(workflowId)).resolves.toEqual([]);
    await expect(
      application.get(OAuthTokenService).getToken(ana.id, 'github'),
    ).rejects.toThrow('not connected');
  });

  it('leaves the other users alone', async () => {
    const ana = await logIn('ana@example.com');
    const bob = await logIn('bob@example.com');
    const workflowId = await createWorkflow(bob);
    await connect(bob, 'github');

    await http().delete('/auth/me').set(ana.auth);

    const { body } = await http().get('/auth/me/export').set(bob.auth);
    expect(body).toMatchObject({
      connectedServices: ['github'],
      workflows: [{ id: workflowId, runs: [{}] }],
    });
  });

  const basic = `Basic ${Buffer.from('client-id:client-secret').toString('base64')}`;
  it.each([
    [
      'github',
      'DELETE',
      'https://api.github.com/applications/client-id/grant',
      basic,
      JSON.stringify({ access_token: TOKEN }),
    ],
    [
      'dropbox',
      'POST',
      'https://api.dropboxapi.com/2/auth/token/revoke',
      `Bearer ${TOKEN}`,
      undefined,
    ],
    [
      'notion',
      'POST',
      'https://api.notion.com/v1/oauth/revoke',
      basic,
      JSON.stringify({ token: TOKEN }),
    ],
    [
      'todoist',
      'POST',
      'https://api.todoist.com/api/v1/revoke',
      basic,
      `token=${TOKEN}`,
    ],
  ])('revokes the token of %s', async (service, method, url, auth, body) => {
    const ana = await logIn('ana@example.com');
    await connect(ana, service);

    await http().delete('/auth/me').set(ana.auth);

    expect(providerFetch).toHaveBeenCalledTimes(1);
    const [address, options] = providerFetch.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(address).toBe(url);
    expect(options).toMatchObject({
      method,
      headers: { Authorization: auth },
    });
    expect(options.body).toBe(body);
  });

  it('refreshes an expired token first, as it could not revoke itself', async () => {
    const ana = await logIn('ana@example.com');
    await connect(ana, 'dropbox', new Date(Date.now() - 1000));
    providerFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ access_token: 'renewed' })),
    );

    const answer = await http().delete('/auth/me').set(ana.auth);

    expect(answer.body).toEqual({ notRevoked: [] });
    const options = (
      providerFetch.mock.calls[1] as unknown as [string, RequestInit]
    )[1];
    expect(options.headers).toMatchObject({ Authorization: 'Bearer renewed' });
  });

  it.each([
    ['refuses', () => Promise.resolve(new Response(TOKEN, { status: 500 }))],
    ['is down', () => Promise.reject(new Error(`no route, ${TOKEN}`))],
  ])('still deletes when a service %s, and says so', async (_name, fails) => {
    const ana = await logIn('ana@example.com');
    await connect(ana, 'github');
    await connect(ana, 'dropbox');
    providerFetch.mockImplementation((address: string) =>
      address.includes('github')
        ? fails()
        : Promise.resolve(new Response('null')),
    );

    const answer = await http().delete('/auth/me').set(ana.auth);

    expect(answer.status).toBe(200);
    expect(answer.body).toEqual({ notRevoked: ['github'] });
    expect((await http().get('/auth/me').set(ana.auth)).status).toBe(401);
    expect(logged.join('\n')).toContain('github');
    expect(logged.join('\n')).not.toContain(TOKEN);
  });
});

describe('the retention of run records', () => {
  it('deletes the runs older than 90 days, and only them', async () => {
    const ana = await logIn('ana@example.com');
    const day = 24 * 60 * 60 * 1000;
    const id = await createWorkflow(ana, new Date(Date.now() - 91 * day));
    await addRun(id, new Date(Date.now() - 89 * day));

    await application.get(DataRetention).deleteOldData(new Date());

    await expect(runs().listRunsOfWorkflow(id)).resolves.toHaveLength(1);
  });

  it('does not stop the server when the database fails', async () => {
    vi.spyOn(runs(), 'deleteRunsStartedBefore').mockRejectedValue(
      new Error('down'),
    );

    await application.get(DataRetention).deleteOldData(new Date());

    expect(logged.join('\n')).toContain('could not be deleted');
  });
});
