import { Logger } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createApplication } from '../src/create-application.js';

describe('timer hooks and API description', () => {
  let application: NestExpressApplication;

  beforeEach(async () => {
    application = await createApplication();
    await application.init();
  });

  afterEach(async () => {
    await application.close();
    vi.restoreAllMocks();
  });

  it('fires the reaction with no client connected', async () => {
    const logMessage = vi.spyOn(Logger.prototype, 'log');
    const message = `tick ${Date.now()}`;

    const response = await request(application.getHttpServer())
      .post('/areas')
      .send({ everySeconds: 1, message });

    await vi.waitFor(
      () =>
        expect(logMessage).toHaveBeenCalledWith(
          `area ${response.body.id} fired: ${message}`,
        ),
      { timeout: 2500 },
    );
  });

  it('serves an OpenAPI description of every route', async () => {
    const response = await request(application.getHttpServer()).get(
      '/docs-json',
    );

    expect(response.status).toBe(200);
    expect(Object.keys(response.body.paths)).toEqual(
      expect.arrayContaining(['/ping', '/areas']),
    );
  });
});
