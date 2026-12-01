import { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createApplication } from '../src/create-application.js';

async function startApplication(): Promise<NestExpressApplication> {
  const application = await createApplication();
  await application.init();
  return application;
}

describe('/areas', () => {
  let application: NestExpressApplication;

  beforeEach(async () => {
    application = await startApplication();
  });

  afterEach(async () => {
    await application.close();
  });

  it('saves an AREA and gives it an id', async () => {
    const response = await request(application.getHttpServer())
      .post('/areas')
      .send({ everySeconds: 5, message: 'drink water' });

    expect(response.status).toBe(201);
    expect(response.body.id).toBeGreaterThan(0);
    expect(response.body.message).toBe('drink water');
  });

  it.each([
    ['interval below one second', { everySeconds: 0, message: 'hello' }],
    ['empty message', { everySeconds: 5, message: '' }],
    ['misspelled field', { everySecond: 5, message: 'hello' }],
    ['interval written as text', { everySeconds: '5', message: 'hello' }],
  ])('refuses %s with 400', async (_caseName, body) => {
    const response = await request(application.getHttpServer())
      .post('/areas')
      .send(body);

    expect(response.status).toBe(400);
  });

  it('refuses JSON cut in the middle with 400', async () => {
    const response = await request(application.getHttpServer())
      .post('/areas')
      .set('Content-Type', 'application/json')
      .send('{"everySeconds":2,"message":"drink');

    expect(response.status).toBe(400);
  });

  it('keeps saved AREAs after a server restart', async () => {
    const message = `restart check ${Date.now()}`;
    await request(application.getHttpServer())
      .post('/areas')
      .send({ everySeconds: 5, message });
    await application.close();

    application = await startApplication();
    const response = await request(application.getHttpServer()).get('/areas');

    expect(
      response.body.map((area: { message: string }) => area.message),
    ).toContain(message);
  });
});
