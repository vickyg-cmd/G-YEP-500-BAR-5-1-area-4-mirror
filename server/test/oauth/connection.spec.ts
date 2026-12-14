import { Logger } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createApplication } from '../../src/create-application.js';
import { OAuthTokenService } from '../../src/oauth/oauth-token.service.js';

// No real provider: fetch is replaced, so these tests only check our side.

const WEB = 'http://localhost:5173';
const BACK = `${WEB}/services`;
const PASSWORD = 'a long enough passphrase';

let application: NestExpressApplication;
let providerFetch: ReturnType<typeof vi.fn>;
let logged: string[];

const http = () => request(application.getHttpServer());

function providerAnswers(body: object, status = 200) {
  providerFetch.mockImplementation(() =>
    Promise.resolve(new Response(JSON.stringify(body), { status })),
  );
}

async function logIn(email: string) {
  const user = await http()
    .post('/auth/register')
    .send({ email, password: PASSWORD });
  const session = await http()
    .post('/auth/login')
    .send({ email, password: PASSWORD });
  return {
    id: user.body.id as string,
    auth: { Authorization: `Bearer ${session.body.token}` },
  };
}

type User = Awaited<ReturnType<typeof logIn>>;

async function start(user: User, service = 'github', redirectTo = BACK) {
  return http()
    .post(`/services/${service}/authorization`)
    .set(user.auth)
    .send({ redirectTo });
}

async function startedState(user: User, service = 'github') {
  const answer = await start(user, service);
  return new URL(answer.body.url as string).searchParams.get('state')!;
}

const finish = (user: User, state: string, service = 'github') =>
  http()
    .post(`/services/${service}/connection`)
    .set(user.auth)
    .send({ code: 'the-code', state });

beforeEach(async () => {
  vi.stubEnv('WEB_CLIENT_ADDRESS', WEB);
  vi.stubEnv('PORT', '8080');
  for (const service of ['GITHUB', 'DROPBOX', 'NOTION']) {
    vi.stubEnv(`${service}_CLIENT_ID`, 'client-id');
    vi.stubEnv(`${service}_CLIENT_SECRET`, 'client-secret');
  }
  vi.stubEnv('TODOIST_CLIENT_ID', '');
  providerFetch = vi.fn();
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

describe('connecting a service', () => {
  it('lists the services, and which ones this server can connect', async () => {
    const ana = await logIn('ana@example.com');

    const answer = await http().get('/services').set(ana.auth);

    expect(answer.body).toContainEqual({
      id: 'github',
      name: 'GitHub',
      available: true,
      connected: false,
    });
    expect(answer.body).toContainEqual(
      expect.objectContaining({ id: 'todoist', available: false }),
    );
  });

  it('sends the user to the provider with the scope, our callback and a state', async () => {
    const ana = await logIn('ana@example.com');

    const url = new URL((await start(ana, 'dropbox')).body.url as string);

    expect(url.origin + url.pathname).toBe(
      'https://www.dropbox.com/oauth2/authorize',
    );
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      client_id: 'client-id',
      redirect_uri: 'http://localhost:8080/oauth/dropbox/callback',
      response_type: 'code',
      scope: 'files.metadata.read files.content.read files.content.write',
      token_access_type: 'offline',
    });
    expect(url.searchParams.get('state')).toHaveLength(43);
    expect(url.search).not.toContain('client-secret');
  });

  it.each([
    `${BACK}/`,
    `${BACK}?next=https://evil.example`,
    `${BACK}/../x`,
    'http://localhost:5174/services',
    'https://localhost:5173/services',
    'http://localhost:5173.evil.example/services',
    'http://localhost:5173@evil.example/services',
    'http://LOCALHOST:5173/services',
  ])('refuses the close but different redirect %s', async (address) => {
    const ana = await logIn('ana@example.com');

    const answer = await start(ana, 'github', address);

    expect(answer.status).toBe(400);
    expect(answer.body.errors[0].path).toBe('redirectTo');
  });

  it('answers 404 for a service with no app, or unknown', async () => {
    const ana = await logIn('ana@example.com');

    expect((await start(ana, 'todoist')).status).toBe(404);
    expect((await start(ana, 'nothing')).status).toBe(404);
  });

  it('passes the code on to the allowed page, and stores nothing yet', async () => {
    const ana = await logIn('ana@example.com');
    const state = await startedState(ana);

    const answer = await http().get(
      `/oauth/github/callback?code=the-code&state=${state}`,
    );

    expect(answer.status).toBe(302);
    expect(answer.headers.location).toBe(
      `${BACK}?service=github&code=the-code&state=${state}`,
    );
    expect(providerFetch).not.toHaveBeenCalled();
  });

  it('says so on the page when the user refused', async () => {
    const ana = await logIn('ana@example.com');
    const state = await startedState(ana);

    const answer = await http().get(
      `/oauth/github/callback?error=access_denied&state=${state}`,
    );

    expect(answer.headers.location).toBe(
      `${BACK}?service=github&error=not_connected`,
    );
    expect((await finish(ana, state)).status).toBe(400);
  });

  it('never redirects for an unknown state or the wrong service', async () => {
    const ana = await logIn('ana@example.com');
    const state = await startedState(ana);

    for (const address of [
      '/oauth/github/callback?code=x&state=unknown',
      '/oauth/github/callback?code=x',
      `/oauth/dropbox/callback?code=x&state=${state}`,
    ]) {
      const answer = await http().get(address);
      expect(answer.status).toBe(400);
      expect(answer.headers.location).toBeUndefined();
    }
  });

  it('stores the token for this user once the client sends the code', async () => {
    const ana = await logIn('ana@example.com');
    const state = await startedState(ana);
    providerAnswers({ access_token: 'secret-access' });

    const answer = await finish(ana, state);

    expect(answer.status).toBe(204);
    const [url, options] = providerFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://github.com/login/oauth/access_token');
    expect(
      Object.fromEntries(new URLSearchParams(options.body as string)),
    ).toEqual({
      grant_type: 'authorization_code',
      code: 'the-code',
      redirect_uri: 'http://localhost:8080/oauth/github/callback',
      client_id: 'client-id',
      client_secret: 'client-secret',
    });
    await expect(
      application.get(OAuthTokenService).getToken(ana.id, 'github'),
    ).resolves.toBe('secret-access');
    const list = await http().get('/services').set(ana.auth);
    expect(list.body).toContainEqual(
      expect.objectContaining({ id: 'github', connected: true }),
    );
    expect(JSON.stringify(list.body)).not.toContain('secret-access');
  });

  it('sends Notion the secret as Basic and a JSON body', async () => {
    const ana = await logIn('ana@example.com');
    const state = await startedState(ana, 'notion');
    providerAnswers({ access_token: 'secret-access' });

    await finish(ana, state, 'notion');

    const options = providerFetch.mock.calls[0]![1] as RequestInit;
    expect(options.headers).toMatchObject({
      Authorization: `Basic ${Buffer.from('client-id:client-secret').toString('base64')}`,
      'Content-Type': 'application/json',
    });
    expect(JSON.parse(options.body as string)).not.toHaveProperty(
      'client_secret',
    );
  });

  it("does not let another user finish someone's request", async () => {
    const attacker = await logIn('attacker@example.com');
    const victim = await logIn('victim@example.com');
    const state = await startedState(attacker);

    const answer = await finish(victim, state);

    expect(answer.status).toBe(400);
    expect(providerFetch).not.toHaveBeenCalled();
  });

  it('accepts a state only once', async () => {
    const ana = await logIn('ana@example.com');
    const state = await startedState(ana);
    providerAnswers({ access_token: 'secret-access' });

    expect((await finish(ana, state)).status).toBe(204);
    expect((await finish(ana, state)).status).toBe(400);
  });

  it('refuses a state older than ten minutes', async () => {
    const ana = await logIn('ana@example.com');
    const state = await startedState(ana);
    const later = Date.now() + 10 * 60_000;
    vi.spyOn(Date, 'now').mockReturnValue(later);

    expect((await finish(ana, state)).status).toBe(400);
  });

  it('answers 502 when the provider refuses, without logging any secret', async () => {
    const ana = await logIn('ana@example.com');
    const state = await startedState(ana);
    providerAnswers({
      error: 'bad_verification_code',
      error_description: 'the-code was wrong for client-secret',
    });

    const answer = await finish(ana, state);

    expect(answer.status).toBe(502);
    const everything = logged.join('\n') + JSON.stringify(answer.body);
    expect(everything).toContain('bad_verification_code');
    for (const secret of ['the-code', 'client-secret', state]) {
      expect(everything).not.toContain(secret);
    }
  });
});
