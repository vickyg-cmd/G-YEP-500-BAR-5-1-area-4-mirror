import { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createApplication } from '../src/create-application.js';

const WEB_CLIENT_ADDRESS = 'http://localhost:5173';

describe('GET /ping', () => {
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

  it('answers with the exact body and a JSON label', async () => {
    const response = await request(application.getHttpServer()).get('/ping');

    expect(response.status).toBe(200);
    expect(response.text).toBe('{"status":"ok"}');
    expect(response.headers['content-type']).toContain('application/json');
  });

  it('does not tell which framework runs the server', async () => {
    const response = await request(application.getHttpServer()).get('/ping');

    expect(response.headers['x-powered-by']).toBeUndefined();
  });

  it('refuses POST requests', async () => {
    const response = await request(application.getHttpServer()).post('/ping');

    expect(response.status).toBe(404);
  });

  it('answers 404 on an unknown route', async () => {
    const response = await request(application.getHttpServer()).get('/unknown');

    expect(response.status).toBe(404);
  });

  it('allows the web client to call the server', async () => {
    const response = await request(application.getHttpServer())
      .get('/ping')
      .set('Origin', WEB_CLIENT_ADDRESS);

    expect(response.headers['access-control-allow-origin']).toBe(
      WEB_CLIENT_ADDRESS,
    );
  });

  // The header never names the other website, so its browser blocks the answer.
  it('does not allow another website', async () => {
    const response = await request(application.getHttpServer())
      .options('/ping')
      .set('Origin', 'http://another-site.example')
      .set('Access-Control-Request-Method', 'GET');

    expect(response.headers['access-control-allow-origin']).toBe(
      WEB_CLIENT_ADDRESS,
    );
  });
});

describe('server start', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('fails clearly when WEB_CLIENT_ADDRESS is not set', async () => {
    vi.stubEnv('WEB_CLIENT_ADDRESS', '');

    await expect(createApplication()).rejects.toThrow(
      'WEB_CLIENT_ADDRESS environment variable is not set',
    );
  });
});
