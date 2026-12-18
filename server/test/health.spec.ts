import * as net from 'node:net';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { createApplication } from '../src/create-application.js';
import { HEALTH_PROVIDERS } from '../src/health/health.service.js';
import type { OAuthProvider } from '../src/oauth/oauth-providers.js';

const WEB_CLIENT_ADDRESS = 'http://localhost:5173';

function startFakeDb(port: number): Promise<net.Server> {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

function stopFakeDb(server: net.Server): Promise<void> {
  return new Promise((resolve, reject) =>
    server.close((err) => (err ? reject(err) : resolve())),
  );
}

describe('GET /health', () => {
  let application: NestExpressApplication;

  beforeEach(async () => {
    vi.stubEnv('WEB_CLIENT_ADDRESS', WEB_CLIENT_ADDRESS);
    application = await createApplication();
    await application.init();
  });

  afterEach(async () => {
    await application.close();
    vi.unstubAllEnvs();
  });

  it('reports ok when the database is reachable', async () => {
    const fakeDb = await startFakeDb(15432);
    vi.stubEnv('DB_HOST', '127.0.0.1');
    vi.stubEnv('DB_PORT', '15432');

    try {
      const response = await request(application.getHttpServer()).get('/health');
      expect(response.status).toBe(200);
      expect(response.body.status).toBe('ok');
      expect(response.body.dependencies.database.status).toBe('up');
      expect(response.body.dependencies.database.required).toBe(true);
    } finally {
      await stopFakeDb(fakeDb);
    }
  });

  it('reports error when the database is unreachable', async () => {
    vi.stubEnv('DB_HOST', '127.0.0.1');
    vi.stubEnv('DB_PORT', '19999');

    const response = await request(application.getHttpServer()).get('/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('error');
    expect(response.body.dependencies.database.status).toBe('down');
    expect(response.body.dependencies.database.required).toBe(true);
  });

  it('answers within 1500 ms when the database is unreachable', async () => {
    vi.stubEnv('DB_HOST', '192.0.2.1');
    vi.stubEnv('DB_PORT', '5432');

    const start = Date.now();
    await request(application.getHttpServer()).get('/health');
    expect(Date.now() - start).toBeLessThan(1500);
  });

  it('does not expose secrets or connection strings', async () => {
    vi.stubEnv('DB_HOST', '127.0.0.1');
    vi.stubEnv('DB_PORT', '19999');
    vi.stubEnv('DB_PASSWORD', 'super_secret_password');

    const response = await request(application.getHttpServer()).get('/health');
    const body = JSON.stringify(response.body);
    expect(body).not.toContain('super_secret_password');
    expect(body).not.toContain('127.0.0.1');
  });

  it('is a public route (no token required)', async () => {
    vi.stubEnv('DB_HOST', '127.0.0.1');
    vi.stubEnv('DB_PORT', '19999');

    const response = await request(application.getHttpServer()).get('/health');
    expect(response.status).not.toBe(401);
  });

  it('reports hook_runner as up when the scheduler is running', async () => {
    vi.stubEnv('DB_HOST', '127.0.0.1');
    vi.stubEnv('DB_PORT', '19999');

    const response = await request(application.getHttpServer()).get('/health');
    expect(response.body.dependencies.hook_runner.status).toBe('up');
    expect(response.body.dependencies.hook_runner.required).toBe(false);
  });

  it('does not report unconfigured providers', async () => {
    vi.stubEnv('DB_HOST', '127.0.0.1');
    vi.stubEnv('DB_PORT', '19999');

    const response = await request(application.getHttpServer()).get('/health');
    expect(response.body.dependencies.github).toBeUndefined();
    expect(response.body.dependencies.dropbox).toBeUndefined();
    expect(response.body.dependencies.notion).toBeUndefined();
  });

  describe('with a configured OAuth provider', () => {
    const FAKE_PROVIDER_PORT = 15433;
    const fakeProviders: OAuthProvider[] = [
      {
        id: 'github',
        name: 'GitHub (fake)',
        authorizeUrl: 'http://127.0.0.1',
        tokenUrl: `http://127.0.0.1:${FAKE_PROVIDER_PORT}`,
        clientAuthentication: 'body',
        tokenBody: 'form',
        revocation: {
          method: 'DELETE',
          url: 'http://127.0.0.1',
          authentication: 'basic',
        },
      },
    ];

    let providerApplication: NestExpressApplication;

    beforeEach(async () => {
      vi.stubEnv('WEB_CLIENT_ADDRESS', WEB_CLIENT_ADDRESS);
      const moduleRef = await Test.createTestingModule({
        imports: [AppModule],
      })
        .overrideProvider(HEALTH_PROVIDERS)
        .useValue(fakeProviders)
        .compile();
      providerApplication =
        moduleRef.createNestApplication<NestExpressApplication>();
      await providerApplication.init();
    });

    afterEach(async () => {
      await providerApplication.close();
      vi.unstubAllEnvs();
    });

    it('reports a configured OAuth provider in dependencies', async () => {
      const fakeDb = await startFakeDb(15432);
      const fakeProvider = await startFakeDb(FAKE_PROVIDER_PORT);
      vi.stubEnv('DB_HOST', '127.0.0.1');
      vi.stubEnv('DB_PORT', '15432');
      vi.stubEnv('GITHUB_CLIENT_ID', 'fake-id');
      vi.stubEnv('GITHUB_CLIENT_SECRET', 'fake-secret');

      try {
        const response = await request(providerApplication.getHttpServer()).get(
          '/health',
        );
        expect(response.body.dependencies.github).toBeDefined();
        expect(response.body.dependencies.github.required).toBe(false);
      } finally {
        await stopFakeDb(fakeDb);
        await stopFakeDb(fakeProvider);
      }
    });

    it('answers within 1500 ms when all dependencies are unreachable', async () => {
      vi.stubEnv('DB_HOST', '192.0.2.1');
      vi.stubEnv('DB_PORT', '5432');
      vi.stubEnv('GITHUB_CLIENT_ID', 'fake-id');
      vi.stubEnv('GITHUB_CLIENT_SECRET', 'fake-secret');
      // tokenUrl points to 127.0.0.1:FAKE_PROVIDER_PORT, nothing listening → fast fail

      const start = Date.now();
      await request(providerApplication.getHttpServer()).get('/health');
      expect(Date.now() - start).toBeLessThan(1500);
    });
  });
});
