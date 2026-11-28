import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';
import type { AboutResponse } from '../../src/about/about.responses.js';
import { REGISTERED_SERVICES } from '../../src/nodes/nodes.module.js';
import type { Service } from '../../src/nodes/node-type.js';
import { registeredServices } from '../../src/nodes/registered-services.js';

// Everything a new service needs: this declaration, and one line in the
// registration list. Here the test adds that line itself.
const echoService: Service = {
  id: 'echo',
  name: 'Echo',
  description: 'Gives back what it receives',
  nodeTypes: [
    {
      id: 'echo.repeat',
      kind: 'reaction',
      description: 'Repeat a text',
      parameters: { text: { description: 'The text', required: true } },
      publishes: ['text'],
      validateParameters: () => [],
      execute: ({ text }) => Promise.resolve({ text }),
    },
  ],
};

let application: INestApplication;

async function startWith(services: readonly Service[]) {
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(REGISTERED_SERVICES)
    .useValue(services)
    .compile();
  application = module.createNestApplication();
  await application.init();
}

async function readAbout(): Promise<AboutResponse> {
  const response = await request(application.getHttpServer())
    .get('/about.json')
    .expect(200);
  return response.body as AboutResponse;
}

afterEach(async () => {
  await application.close();
});

describe('GET /about.json', () => {
  it('describes the registered services, without a session', async () => {
    await startWith(registeredServices);

    const about = await readAbout();

    expect(about.version).toBe(1);
    expect(about.services.map((service) => service.id)).toEqual(
      registeredServices.map((service) => service.id),
    );
    const todoist = about.services.find((service) => service.id === 'todoist')!;
    expect(todoist.actions).toEqual([]);
    expect(todoist.reactions[0]).toEqual({
      id: 'todoist.create_task',
      description: 'Create a task',
      parameters: [
        { name: 'content', description: 'Text of the task', required: true },
        {
          name: 'due',
          description: 'Due date in words, such as "tomorrow"',
          required: false,
        },
      ],
      publishes: ['task_id', 'url'],
    });
  });

  it('shows a new node type once registered, in the same format', async () => {
    await startWith([...registeredServices, echoService]);

    const about = await readAbout();

    expect(about.services.at(-1)).toEqual({
      id: 'echo',
      name: 'Echo',
      description: 'Gives back what it receives',
      actions: [],
      reactions: [
        {
          id: 'echo.repeat',
          description: 'Repeat a text',
          parameters: [
            { name: 'text', description: 'The text', required: true },
          ],
          publishes: ['text'],
        },
      ],
    });
  });

  it('lets a workflow use the new node type, with no other change', async () => {
    await startWith([...registeredServices, echoService]);
    const server = application.getHttpServer();
    const user = {
      email: 'ana@example.com',
      password: 'correct horse battery',
    };
    await request(server).post('/auth/register').send(user).expect(201);
    const login = await request(server).post('/auth/login').send(user);

    await request(server)
      .post('/workflows')
      .set('Authorization', `Bearer ${(login.body as { token: string }).token}`)
      .send({
        name: 'Echo the day',
        definition: {
          trigger: {
            id: 'trigger',
            type: 'timer.every_minutes',
            params: { minutes: '5' },
          },
          steps: [
            {
              id: 'repeat',
              type: 'echo.repeat',
              params: { text: '{{ trigger.weekday }}' },
            },
          ],
        },
      })
      .expect(201);
  });
});
