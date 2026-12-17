import { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createApplication } from '../src/create-application.js';

describe('GET /ping', () => {
  let application: NestExpressApplication;

  beforeEach(async () => {
    application = await createApplication();
    await application.init();
  });

  afterEach(async () => {
    await application.close();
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
});
