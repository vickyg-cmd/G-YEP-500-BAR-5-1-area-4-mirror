import { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createApplication } from '../../src/create-application.js';

let application: NestExpressApplication;

beforeEach(async () => {
  vi.stubEnv('WEB_CLIENT_ADDRESS', 'http://localhost:5173');
  application = await createApplication();
  await application.init();
});

afterEach(async () => {
  await application.close();
  vi.unstubAllEnvs();
});

function server() {
  return request(application.getHttpServer());
}

/** Registers a new user and answers the Authorization header of its session. */
async function logInAs(email: string): Promise<string> {
  const password = 'correct horse battery staple';
  await server().post('/auth/register').send({ email, password }).expect(201);
  const login = await server()
    .post('/auth/login')
    .send({ email, password })
    .expect(200);
  return `Bearer ${(login.body as { token: string }).token}`;
}

/** Uses the interim catalogue of node-catalogue.ts. */
function validDefinition() {
  return {
    trigger: {
      id: 'trigger',
      type: 'timer.every_minutes',
      params: { minutes: '5' },
    },
    steps: [
      {
        id: 'first_task',
        type: 'todoist.create_task',
        params: { content: 'Fired on {{ trigger.weekday }}' },
      },
      {
        id: 'second_task',
        type: 'todoist.create_task',
        params: { content: 'Follows task {{ first_task.task_id }}' },
      },
    ],
  };
}

async function createWorkflow(
  authorization: string,
  definition: unknown = validDefinition(),
) {
  return server()
    .post('/workflows')
    .set('Authorization', authorization)
    .send({ name: 'Every 5 minutes', definition });
}

async function createWorkflowId(authorization: string): Promise<string> {
  const response = await createWorkflow(authorization);
  expect(response.status).toBe(201);
  return (response.body as { id: string }).id;
}

const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';

describe('POST /workflows', () => {
  it('saves a valid workflow, enabled, and answers it without its owner', async () => {
    const ana = await logInAs('ana@example.com');

    const response = await createWorkflow(ana);

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      name: 'Every 5 minutes',
      enabled: true,
      definition: validDefinition(),
    });
    expect(response.body).not.toHaveProperty('ownerId');
  });

  it('refuses a placeholder to a key nobody publishes, with its path', async () => {
    const ana = await logInAs('ana@example.com');
    const definition = validDefinition();
    definition.steps[1]!.params.content = '{{ first_task.secret }}';

    const response = await createWorkflow(ana, definition);

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      statusCode: 400,
      error: 'Bad Request',
      message: 'Invalid workflow',
      errors: [
        {
          path: 'definition.steps[1].params.content',
          message: expect.stringContaining('does not publish "secret"'),
        },
      ],
    });
  });

  it('refuses a nested condition', async () => {
    const ana = await logInAs('ana@example.com');
    const nested = {
      left: 'trigger.weekday',
      operator: 'equals',
      right: 'monday',
      then: [],
      else: [],
    };
    const definition = {
      ...validDefinition(),
      condition: { ...nested, then: [nested] },
    };

    const response = await createWorkflow(ana, definition);

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ message: 'Invalid workflow' });
  });

  it('refuses a definition that is not an object, at the path "definition"', async () => {
    const ana = await logInAs('ana@example.com');

    const response = await createWorkflow(ana, 'not a workflow');

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      message: 'Invalid workflow',
      errors: [{ path: 'definition' }],
    });
  });

  it('refuses a workflow without any reaction', async () => {
    const ana = await logInAs('ana@example.com');

    const response = await createWorkflow(ana, {
      ...validDefinition(),
      steps: [],
    });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      errors: [{ path: 'definition.steps' }],
    });
  });

  // JSON.parse keeps "__proto__" as a normal field. NestJS's ValidationPipe
  // removes such fields from every body before our code runs, so the prototype
  // is never changed and nothing named __proto__ is stored. validateWorkflow()
  // also refuses it, for any caller that does not go through the pipe.
  it('drops a __proto__ field inside the definition, without polluting', async () => {
    const ana = await logInAs('ana@example.com');
    const body =
      '{"name":"x","definition":' +
      JSON.stringify(validDefinition()).replace(
        '{"trigger"',
        '{"__proto__":{"polluted":true},"trigger"',
      ) +
      '}';

    const response = await server()
      .post('/workflows')
      .set('Authorization', ana)
      .set('Content-Type', 'application/json')
      .send(body);

    expect(response.status).toBe(201);
    const stored = (response.body as { definition: object }).definition;
    expect(Object.keys(stored)).toEqual(['trigger', 'steps']);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it.each([
    ['a missing name', { definition: validDefinition() }],
    ['an empty name', { name: '   ', definition: validDefinition() }],
    [
      'a name of 101 characters',
      { name: 'a'.repeat(101), definition: validDefinition() },
    ],
    ['a missing definition', { name: 'x' }],
    [
      'an unknown field',
      { name: 'x', definition: validDefinition(), enabled: false },
    ],
  ])('refuses %s with a 400 that names the field', async (_case, body) => {
    const ana = await logInAs('ana@example.com');

    const response = await server()
      .post('/workflows')
      .set('Authorization', ana)
      .send(body);

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      statusCode: 400,
      error: 'Bad Request',
      message: 'Invalid request body',
    });
    expect(
      (response.body as { errors: unknown[] }).errors.length,
    ).toBeGreaterThan(0);
  });
});

describe('GET /workflows', () => {
  it('lists only the workflows of the logged-in user, without definitions', async () => {
    const ana = await logInAs('ana@example.com');
    const bob = await logInAs('bob@example.com');
    const anaWorkflow = await createWorkflowId(ana);
    await createWorkflowId(bob);

    const response = await server().get('/workflows').set('Authorization', ana);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([
      expect.objectContaining({ id: anaWorkflow, enabled: true }),
    ]);
    expect((response.body as object[])[0]).not.toHaveProperty('definition');
  });

  it('answers an empty list to a new user', async () => {
    const ana = await logInAs('ana@example.com');

    const response = await server().get('/workflows').set('Authorization', ana);

    expect(response.body).toEqual([]);
  });
});

describe('GET /workflows/:id', () => {
  it('answers the whole workflow to its owner', async () => {
    const ana = await logInAs('ana@example.com');
    const id = await createWorkflowId(ana);

    const response = await server()
      .get(`/workflows/${id}`)
      .set('Authorization', ana);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id, definition: validDefinition() });
  });

  it('answers 404 to another user, as for a workflow that does not exist', async () => {
    const ana = await logInAs('ana@example.com');
    const bob = await logInAs('bob@example.com');
    const id = await createWorkflowId(ana);

    const asBob = await server()
      .get(`/workflows/${id}`)
      .set('Authorization', bob);
    const unknown = await server()
      .get(`/workflows/${UNKNOWN_ID}`)
      .set('Authorization', bob);

    expect(asBob.status).toBe(404);
    expect(asBob.body).toEqual(unknown.body);
    expect(asBob.body).toMatchObject({
      statusCode: 404,
      error: 'Not Found',
      message: 'Workflow not found',
    });
  });

  it('refuses an id that is not a UUID with 400', async () => {
    const ana = await logInAs('ana@example.com');

    const response = await server()
      .get('/workflows/42')
      .set('Authorization', ana);

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      message: 'The id is not a UUID',
      errors: [{ path: 'id' }],
    });
  });
});

describe('PATCH /workflows/:id', () => {
  it('disables, then enables again', async () => {
    const ana = await logInAs('ana@example.com');
    const id = await createWorkflowId(ana);

    const disabled = await server()
      .patch(`/workflows/${id}`)
      .set('Authorization', ana)
      .send({ enabled: false });
    const listed = await server().get('/workflows').set('Authorization', ana);
    const enabled = await server()
      .patch(`/workflows/${id}`)
      .set('Authorization', ana)
      .send({ enabled: true });

    expect(disabled.status).toBe(200);
    expect(disabled.body).toMatchObject({ id, enabled: false });
    expect(listed.body).toEqual([expect.objectContaining({ enabled: false })]);
    expect(enabled.body).toMatchObject({ id, enabled: true });
  });

  it("does not change another user's workflow, and answers 404", async () => {
    const ana = await logInAs('ana@example.com');
    const bob = await logInAs('bob@example.com');
    const id = await createWorkflowId(ana);

    const response = await server()
      .patch(`/workflows/${id}`)
      .set('Authorization', bob)
      .send({ enabled: false });
    const asAna = await server()
      .get(`/workflows/${id}`)
      .set('Authorization', ana);

    expect(response.status).toBe(404);
    expect(asAna.body).toMatchObject({ enabled: true });
  });

  it.each([
    ['a missing enabled', {}],
    ['an enabled that is text', { enabled: 'false' }],
    ['another field', { enabled: false, name: 'renamed' }],
  ])('refuses %s with 400', async (_case, body) => {
    const ana = await logInAs('ana@example.com');
    const id = await createWorkflowId(ana);

    const response = await server()
      .patch(`/workflows/${id}`)
      .set('Authorization', ana)
      .send(body);

    expect(response.status).toBe(400);
  });
});

describe('GET /workflows/:id/runs', () => {
  it('answers an empty history until the engine writes runs', async () => {
    const ana = await logInAs('ana@example.com');
    const id = await createWorkflowId(ana);

    const response = await server()
      .get(`/workflows/${id}/runs`)
      .set('Authorization', ana);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it("answers 404 for another user's workflow", async () => {
    const ana = await logInAs('ana@example.com');
    const bob = await logInAs('bob@example.com');
    const id = await createWorkflowId(ana);

    const response = await server()
      .get(`/workflows/${id}/runs`)
      .set('Authorization', bob);

    expect(response.status).toBe(404);
  });
});

describe('without a session', () => {
  it.each([
    ['post', '/workflows'],
    ['get', '/workflows'],
    ['get', `/workflows/${UNKNOWN_ID}`],
    ['patch', `/workflows/${UNKNOWN_ID}`],
    ['get', `/workflows/${UNKNOWN_ID}/runs`],
  ] as const)('%s %s answers 401 with the same shape', async (method, path) => {
    const response = await server()[method](path);

    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({
      statusCode: 401,
      error: 'Unauthorized',
      message: expect.any(String),
    });
  });
});
