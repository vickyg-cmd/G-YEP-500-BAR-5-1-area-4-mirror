import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import { InMemorySessionsRepository } from '../../src/auth/in-memory-sessions.repository.js';
import { PostgresSessionsRepository } from '../../src/auth/postgres-sessions.repository.js';
import type { SessionsRepository } from '../../src/auth/sessions.repository.js';
import { CreateUsers20261128000000 } from '../../src/migrations/20261128000000-CreateUsers.js';
import { CreateSessionsAndWorkflows20261130000000 } from '../../src/migrations/20261130000000-CreateSessionsAndWorkflows.js';
import { CreateRuns20261205000000 } from '../../src/migrations/20261205000000-CreateRuns.js';
import { InMemoryRunsRepository } from '../../src/runs/in-memory-runs.repository.js';
import { PostgresRunsRepository } from '../../src/runs/postgres-runs.repository.js';
import type { Run, RunsRepository } from '../../src/runs/runs.repository.js';
import { CreateServiceTokens20261206000000 } from '../../src/migrations/20261206000000-CreateServiceTokens.js';
import { CreateHandledEvents20261211000000 } from '../../src/migrations/20261211000000-CreateHandledEvents.js';
import type { HandledEventsRepository } from '../../src/hooks/handled-events.repository.js';
import { InMemoryHandledEventsRepository } from '../../src/hooks/in-memory-handled-events.repository.js';
import { PostgresHandledEventsRepository } from '../../src/hooks/postgres-handled-events.repository.js';
import { InMemoryServiceTokensRepository } from '../../src/oauth/in-memory-service-tokens.repository.js';
import { PostgresServiceTokensRepository } from '../../src/oauth/postgres-service-tokens.repository.js';
import type { ServiceTokensRepository } from '../../src/oauth/service-tokens.repository.js';
import { InMemoryUsersRepository } from '../../src/users/in-memory-users.repository.js';
import { PostgresUsersRepository } from '../../src/users/postgres-users.repository.js';
import {
  EmailAlreadyUsedError,
  type UsersRepository,
} from '../../src/users/users.repository.js';
import type { WorkflowDefinition } from '../../src/workflows/definition/workflow-definition.js';
import { InMemoryWorkflowsRepository } from '../../src/workflows/in-memory-workflows.repository.js';
import { PostgresWorkflowsRepository } from '../../src/workflows/postgres-workflows.repository.js';
import type { WorkflowsRepository } from '../../src/workflows/workflows.repository.js';

// The same rules for both versions of each repository: the services cannot
// tell them apart. The PostgreSQL ones run only when a test database is
// configured, so `npm test` needs no database:
//
//   DB_HOST=localhost DB_PORT=5432 TEST_DB_NAME=area_test \
//   DB_MIGRATION_USER=postgres DB_MIGRATION_PASSWORD=… \
//   DB_USER=area_server DB_PASSWORD=… npx vitest run test/database
//
// The tables are created as the migration user, and the repositories use the
// limited server user, as in production: a missing right shows up here.

interface Repositories {
  users: UsersRepository;
  sessions: SessionsRepository;
  workflows: WorkflowsRepository;
  runs: RunsRepository;
  serviceTokens: ServiceTokensRepository;
  handledEvents: HandledEventsRepository;
}

const DEFINITION: WorkflowDefinition = {
  trigger: {
    id: 'trigger',
    type: 'timer.every_minutes',
    params: { minutes: '5' },
  },
  steps: [
    {
      id: 'reaction_1',
      type: 'todoist.create_task',
      params: { content: 'Water {{ trigger.weekday }}' },
    },
    {
      id: 'reaction_2',
      type: 'todoist.close_task',
      params: { task_id: '{{ reaction_1.task_id }}' },
    },
  ],
  condition: {
    left: 'trigger.weekday',
    operator: 'equals',
    right: 'Monday',
    then: [
      {
        id: 'reaction_3',
        type: 'todoist.create_task',
        params: { content: 'Monday' },
      },
    ],
    else: [
      {
        id: 'reaction_4',
        type: 'todoist.create_task',
        params: { content: 'Not Monday' },
      },
      {
        id: 'reaction_5',
        type: 'todoist.create_task',
        params: { content: 'Again', due: 'tomorrow' },
      },
    ],
  },
};

const HASH = 'not-a-real-hash';

const isTestDatabaseConfigured = Boolean(
  process.env.DB_HOST && process.env.TEST_DB_NAME,
);

let migrations: DataSource;
let database: DataSource;

function connect(username?: string, password?: string) {
  return new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT ?? 5432),
    username,
    password,
    database: process.env.TEST_DB_NAME,
    migrations: [
      CreateUsers20261128000000,
      CreateSessionsAndWorkflows20261130000000,
      CreateRuns20261205000000,
      CreateServiceTokens20261206000000,
      CreateHandledEvents20261211000000,
    ],
  });
}

const versions: [string, () => Repositories, boolean][] = [
  [
    'in memory',
    () => ({
      users: new InMemoryUsersRepository(),
      sessions: new InMemorySessionsRepository(),
      workflows: new InMemoryWorkflowsRepository(),
      runs: new InMemoryRunsRepository(),
      serviceTokens: new InMemoryServiceTokensRepository(),
      handledEvents: new InMemoryHandledEventsRepository(),
    }),
    true,
  ],
  [
    'PostgreSQL',
    () => ({
      users: new PostgresUsersRepository(database),
      sessions: new PostgresSessionsRepository(database),
      workflows: new PostgresWorkflowsRepository(database),
      runs: new PostgresRunsRepository(database),
      serviceTokens: new PostgresServiceTokensRepository(database),
      handledEvents: new PostgresHandledEventsRepository(database),
    }),
    isTestDatabaseConfigured,
  ],
];

describe.each(versions)('the %s repositories', (version, create, enabled) => {
  let repositories: Repositories;

  if (version === 'PostgreSQL') {
    beforeAll(async () => {
      if (!enabled) return;
      migrations = await connect(
        process.env.DB_MIGRATION_USER,
        process.env.DB_MIGRATION_PASSWORD,
      ).initialize();
      await migrations.runMigrations();
      database = await connect(
        process.env.DB_USER,
        process.env.DB_PASSWORD,
      ).initialize();
    });
    beforeEach(async () => {
      if (!enabled) return;
      // Everything belongs to a user, so this empties every table.
      await migrations.query('TRUNCATE users CASCADE');
    });
    afterAll(async () => {
      await database?.destroy();
      await migrations?.destroy();
    });
  }

  beforeEach(() => {
    repositories = create();
  });

  describe.runIf(enabled)('users', () => {
    it('finds a user by email and by id', async () => {
      const user = await repositories.users.createUser('ana@example.com', HASH);

      expect(user).toMatchObject({
        email: 'ana@example.com',
        passwordHash: HASH,
      });
      expect(user.createdAt).toBeInstanceOf(Date);
      await expect(
        repositories.users.findUserByEmail('ana@example.com'),
      ).resolves.toEqual(user);
      await expect(repositories.users.findUserById(user.id)).resolves.toEqual(
        user,
      );
    });

    it('refuses a second account with the same email', async () => {
      await repositories.users.createUser('ana@example.com', HASH);

      await expect(
        repositories.users.createUser('ana@example.com', HASH),
      ).rejects.toBeInstanceOf(EmailAlreadyUsedError);
    });

    it('answers undefined for an unknown user', async () => {
      await expect(
        repositories.users.findUserByEmail('nobody@example.com'),
      ).resolves.toBeUndefined();
      await expect(
        repositories.users.findUserById('00000000-0000-4000-8000-000000000000'),
      ).resolves.toBeUndefined();
    });
  });

  describe.runIf(enabled)('sessions', () => {
    it('finds a saved session, and not after it is deleted', async () => {
      const ana = await repositories.users.createUser('ana@example.com', HASH);
      const session = {
        tokenHash: 'hash-1',
        userId: ana.id,
        expiresAt: new Date('2027-01-01T00:00:00Z'),
      };

      await repositories.sessions.saveSession(session);
      await expect(
        repositories.sessions.findSessionByTokenHash('hash-1'),
      ).resolves.toEqual(session);

      await repositories.sessions.deleteSession('hash-1');
      await expect(
        repositories.sessions.findSessionByTokenHash('hash-1'),
      ).resolves.toBeUndefined();
    });

    it('deletes only the expired sessions', async () => {
      const ana = await repositories.users.createUser('ana@example.com', HASH);
      const now = new Date('2026-12-01T12:00:00Z');
      await repositories.sessions.saveSession({
        tokenHash: 'old',
        userId: ana.id,
        expiresAt: new Date('2026-12-01T11:59:59Z'),
      });
      await repositories.sessions.saveSession({
        tokenHash: 'now',
        userId: ana.id,
        expiresAt: now,
      });
      await repositories.sessions.saveSession({
        tokenHash: 'new',
        userId: ana.id,
        expiresAt: new Date('2026-12-01T12:00:01Z'),
      });

      await repositories.sessions.deleteExpiredSessions(now);

      await expect(
        repositories.sessions.findSessionByTokenHash('old'),
      ).resolves.toBeUndefined();
      await expect(
        repositories.sessions.findSessionByTokenHash('now'),
      ).resolves.toBeUndefined();
      await expect(
        repositories.sessions.findSessionByTokenHash('new'),
      ).resolves.toBeDefined();
    });
  });

  describe.runIf(enabled)('workflows', () => {
    async function twoUsers() {
      const ana = await repositories.users.createUser('ana@example.com', HASH);
      const bob = await repositories.users.createUser('bob@example.com', HASH);
      return { ana: ana.id, bob: bob.id };
    }

    it('gives back the exact definition that was saved: steps, condition and both branches', async () => {
      const { ana } = await twoUsers();

      const created = await repositories.workflows.createWorkflow({
        ownerId: ana,
        name: 'Plants',
        definition: DEFINITION,
      });

      expect(created).toMatchObject({
        ownerId: ana,
        name: 'Plants',
        enabled: true,
        definition: DEFINITION,
      });
      await expect(
        repositories.workflows.findWorkflowOfOwner(ana, created.id),
      ).resolves.toEqual(created);
    });

    it('saves a workflow with no condition', async () => {
      const { ana } = await twoUsers();
      const definition: WorkflowDefinition = {
        trigger: DEFINITION.trigger,
        steps: DEFINITION.steps,
      };

      const created = await repositories.workflows.createWorkflow({
        ownerId: ana,
        name: 'No condition',
        definition,
      });

      const found = await repositories.workflows.findWorkflowOfOwner(
        ana,
        created.id,
      );
      expect(found?.definition).toEqual(definition);
      expect(found?.definition).not.toHaveProperty('condition');
    });

    it("never gives a user another user's workflow", async () => {
      const { ana, bob } = await twoUsers();
      const anas = await repositories.workflows.createWorkflow({
        ownerId: ana,
        name: 'Ana',
        definition: DEFINITION,
      });

      await expect(
        repositories.workflows.findWorkflowOfOwner(bob, anas.id),
      ).resolves.toBeUndefined();
      await expect(
        repositories.workflows.setWorkflowEnabled(bob, anas.id, false),
      ).resolves.toBeUndefined();
      await expect(
        repositories.workflows.listWorkflowsOfOwner(bob),
      ).resolves.toEqual([]);
      await expect(
        repositories.workflows.findWorkflowOfOwner(ana, anas.id),
      ).resolves.toMatchObject({ enabled: true });
    });

    it("lists a user's workflows in the order they were created", async () => {
      const { ana, bob } = await twoUsers();
      const first = await repositories.workflows.createWorkflow({
        ownerId: ana,
        name: 'First',
        definition: DEFINITION,
      });
      await repositories.workflows.createWorkflow({
        ownerId: bob,
        name: 'Bob',
        definition: DEFINITION,
      });
      await new Promise((resolve) => setTimeout(resolve, 2));
      const second = await repositories.workflows.createWorkflow({
        ownerId: ana,
        name: 'Second',
        definition: DEFINITION,
      });

      const names = (
        await repositories.workflows.listWorkflowsOfOwner(ana)
      ).map((workflow) => workflow.name);

      expect(names).toEqual([first.name, second.name]);
    });

    it('disables a workflow, and the scheduler no longer lists it', async () => {
      const { ana, bob } = await twoUsers();
      const anas = await repositories.workflows.createWorkflow({
        ownerId: ana,
        name: 'Ana',
        definition: DEFINITION,
      });
      const bobs = await repositories.workflows.createWorkflow({
        ownerId: bob,
        name: 'Bob',
        definition: DEFINITION,
      });

      const disabled = await repositories.workflows.setWorkflowEnabled(
        ana,
        anas.id,
        false,
      );

      expect(disabled).toMatchObject({
        id: anas.id,
        enabled: false,
        definition: DEFINITION,
      });
      expect(disabled!.updatedAt.getTime()).toBeGreaterThanOrEqual(
        anas.updatedAt.getTime(),
      );
      const enabled = await repositories.workflows.listEnabledWorkflows();
      expect(enabled.map((workflow) => workflow.id)).toEqual([bobs.id]);
      expect(enabled[0]!.definition).toEqual(DEFINITION);
    });
  });

  describe.runIf(enabled)('runs', () => {
    async function aWorkflow() {
      const ana = await repositories.users.createUser('ana@example.com', HASH);
      const workflow = await repositories.workflows.createWorkflow({
        ownerId: ana.id,
        name: 'Ana',
        definition: DEFINITION,
      });
      return workflow.id;
    }

    function running(workflowId: string, startedAt: string): Run {
      return {
        id: randomUUID(),
        workflowId,
        startedAt: new Date(startedAt),
        finishedAt: undefined,
        outcome: 'running',
        nodes: [],
      };
    }

    function finished(
      run: Run,
      outcome: 'succeeded' | 'failed',
      seconds: number,
    ): Run {
      return {
        ...run,
        outcome,
        finishedAt: new Date(run.startedAt.getTime() + seconds * 1000),
        nodes: [
          { nodeId: 'trigger', input: {}, output: { weekday: 'Monday' } },
          {
            nodeId: 'reaction_1',
            input: { content: 'Water', due: 'today' },
            output: {},
            ...(outcome === 'failed' ? { error: 'Service is down' } : {}),
          },
        ],
        condition: { result: true },
      };
    }

    it('gives back a finished run exactly, most recent first', async () => {
      const workflowId = await aWorkflow();
      const older = running(workflowId, '2026-12-01T10:00:00Z');
      const newer = running(workflowId, '2026-12-02T10:00:00Z');
      await repositories.runs.saveRun(older);
      await repositories.runs.saveRun(newer);
      await repositories.runs.saveRun(finished(older, 'failed', 4));

      await expect(
        repositories.runs.listRunsOfWorkflow(workflowId),
      ).resolves.toEqual([newer, finished(older, 'failed', 4)]);
    });

    it('never overwrites a finished run', async () => {
      const workflowId = await aWorkflow();
      const run = running(workflowId, '2026-12-01T10:00:00Z');
      await repositories.runs.saveRun(finished(run, 'succeeded', 1));

      await expect(
        repositories.runs.saveRun(finished(run, 'failed', 2)),
      ).rejects.toThrow('already finished');
      await expect(
        repositories.runs.listRunsOfWorkflow(workflowId),
      ).resolves.toEqual([finished(run, 'succeeded', 1)]);
    });

    it('counts the runs of each workflow and adds up their time', async () => {
      const workflowId = await aWorkflow();
      await expect(repositories.runs.summarizeRuns()).resolves.toEqual([]);

      const at = '2026-12-01T10:00:00Z';
      await repositories.runs.saveRun(
        finished(running(workflowId, at), 'succeeded', 2),
      );
      await repositories.runs.saveRun(
        finished(running(workflowId, at), 'failed', 4.5),
      );
      await repositories.runs.saveRun(running(workflowId, at));

      await expect(repositories.runs.summarizeRuns()).resolves.toEqual([
        {
          workflowId,
          running: 1,
          succeeded: 1,
          failed: 1,
          durationSeconds: 6.5,
        },
      ]);
    });
  });

  describe.runIf(enabled)('deleting the data of a user (SEC-GDPR)', () => {
    async function createAccount(email: string) {
      const user = await repositories.users.createUser(email, HASH);
      const workflow = await repositories.workflows.createWorkflow({
        ownerId: user.id,
        name: 'W',
        definition: DEFINITION,
      });
      const run = (startedAt: Date) =>
        repositories.runs.saveRun({
          id: randomUUID(),
          workflowId: workflow.id,
          startedAt,
          finishedAt: startedAt,
          outcome: 'succeeded',
          nodes: [],
        });
      await run(new Date('2026-01-01T00:00:00Z'));
      await run(new Date('2026-06-01T00:00:00Z'));
      await repositories.sessions.saveSession({
        tokenHash: email,
        userId: user.id,
        expiresAt: new Date('2030-01-01T00:00:00Z'),
      });
      await repositories.serviceTokens.saveToken({
        userId: user.id,
        serviceId: 'github',
        encryptedToken: Buffer.from('x'),
        expiresAt: undefined,
      });
      const count = async () => [
        (await repositories.users.findUserById(user.id)) ? 1 : 0,
        (await repositories.sessions.findSessionByTokenHash(email)) ? 1 : 0,
        (await repositories.workflows.listWorkflowsOfOwner(user.id)).length,
        (await repositories.runs.listRunsOfWorkflow(workflow.id)).length,
        (await repositories.serviceTokens.listConnectedServices(user.id))
          .length,
      ];
      return { user, workflow, count };
    }

    it('deletes what it is asked to, of this user only', async () => {
      const ana = await createAccount('ana@example.com');
      const bob = await createAccount('bob@example.com');

      await repositories.runs.deleteRunsOfWorkflow(ana.workflow.id);
      await repositories.serviceTokens.deleteTokensOfUser(ana.user.id);
      await repositories.sessions.deleteSessionsOfUser(ana.user.id);
      await repositories.workflows.deleteWorkflowsOfOwner(ana.user.id);
      await expect(ana.count()).resolves.toEqual([1, 0, 0, 0, 0]);
      await repositories.users.deleteUser(ana.user.id);

      await expect(ana.count()).resolves.toEqual([0, 0, 0, 0, 0]);
      await expect(bob.count()).resolves.toEqual([1, 1, 1, 2, 1]);
    });

    it('deletes the runs started before a date, and counts them', async () => {
      const ana = await createAccount('ana@example.com');

      await expect(
        repositories.runs.deleteRunsStartedBefore(
          new Date('2026-03-01T00:00:00Z'),
        ),
      ).resolves.toBe(1);

      await expect(ana.count()).resolves.toEqual([1, 1, 1, 1, 1]);
    });

    // In memory, AccountService deletes each part.
    it.runIf(version === 'PostgreSQL')(
      'takes everything with the user, even without asking',
      async () => {
        const ana = await createAccount('ana@example.com');
        await repositories.handledEvents.recordIfNew(ana.workflow.id, 'x');

        await repositories.users.deleteUser(ana.user.id);

        await expect(ana.count()).resolves.toEqual([0, 0, 0, 0, 0]);
        await expect(
          database.query('SELECT 1 FROM handled_events WHERE workflow_id = $1', [
            ana.workflow.id,
          ]),
        ).resolves.toEqual([]);
      },
    );
  });

  describe.runIf(enabled)('handled events', () => {
    it('is new once for each workflow', async () => {
      const ana = await repositories.users.createUser('ana@example.com', HASH);
      const [first, second] = await Promise.all(
        ['A', 'B'].map((name) =>
          repositories.workflows.createWorkflow({
            ownerId: ana.id,
            name,
            definition: DEFINITION,
          }),
        ),
      );
      const record = (workflowId: string, event: string) =>
        repositories.handledEvents.recordIfNew(workflowId, event);

      await expect(record(first!.id, 'x')).resolves.toBe(true);
      await expect(record(first!.id, 'x')).resolves.toBe(false);
      await expect(record(first!.id, 'y')).resolves.toBe(true);
      await expect(record(second!.id, 'x')).resolves.toBe(true);
    });
  });

  describe.runIf(enabled)('service tokens', () => {
    it('replaces the bytes of a token, unless it changed meanwhile', async () => {
      const ana = await repositories.users.createUser('ana@example.com', HASH);
      const token = {
        userId: ana.id,
        serviceId: 'github',
        encryptedToken: Buffer.from('old key'),
        expiresAt: new Date('2027-01-01T00:00:00Z'),
      };
      const moved = { ...token, encryptedToken: Buffer.from('new key') };
      await repositories.serviceTokens.saveToken(token);

      for (const bytes of ['new key', 'too late']) {
        await repositories.serviceTokens.replaceEncryptedToken(
          token,
          Buffer.from(bytes),
        );
      }

      await expect(repositories.serviceTokens.listAllTokens()).resolves.toEqual(
        [moved],
      );
    });

    it('gives back the bytes, one token per user and service', async () => {
      const ana = await repositories.users.createUser('ana@example.com', HASH);
      const bob = await repositories.users.createUser('bob@example.com', HASH);
      const token = {
        userId: ana.id,
        serviceId: 'github',
        encryptedToken: Buffer.from([0, 1, 2, 255]),
        expiresAt: undefined,
      };
      const newer = {
        ...token,
        encryptedToken: Buffer.from('newer'),
        expiresAt: new Date('2027-01-01T00:00:00Z'),
      };

      await repositories.serviceTokens.saveToken(token);
      await expect(
        repositories.serviceTokens.findToken(ana.id, 'github'),
      ).resolves.toEqual(token);
      await repositories.serviceTokens.saveToken(newer);
      await repositories.serviceTokens.saveToken({
        ...token,
        serviceId: 'dropbox',
      });

      await expect(
        repositories.serviceTokens.findToken(ana.id, 'github'),
      ).resolves.toEqual(newer);
      await expect(
        repositories.serviceTokens.listConnectedServices(ana.id),
      ).resolves.toEqual(['dropbox', 'github']);
      await expect(
        repositories.serviceTokens.findToken(bob.id, 'github'),
      ).resolves.toBeUndefined();
    });
  });
});

describe.runIf(isTestDatabaseConfigured)(
  'the PostgreSQL tables on their own',
  () => {
    // These go around the repositories, as if our code had a bug (research 03).
    let ana: string;
    let workflow: string;

    beforeAll(async () => {
      migrations = await connect(
        process.env.DB_MIGRATION_USER,
        process.env.DB_MIGRATION_PASSWORD,
      ).initialize();
      await migrations.runMigrations();
    });
    afterAll(async () => {
      await migrations?.destroy();
    });
    beforeEach(async () => {
      await migrations.query('TRUNCATE users CASCADE');
      ana = (
        await new PostgresUsersRepository(migrations).createUser(
          'ana@example.com',
          HASH,
        )
      ).id;
      workflow = (
        await new PostgresWorkflowsRepository(migrations).createWorkflow({
          ownerId: ana,
          name: 'Ana',
          definition: DEFINITION,
        })
      ).id;
    });

    async function insertNode(
      kind: string,
      branch: string,
      position: number,
      nodeId: string | null,
    ) {
      await migrations.query(
        `INSERT INTO workflow_nodes (workflow_id, kind, branch, position, node_id, type) VALUES ($1, $2, $3, $4, $5, 'x')`,
        [workflow, kind, branch, position, nodeId],
      );
    }

    it.each([
      ['a second trigger', 'trigger', 'main', 0, 'trigger_2'],
      ['a trigger that is not first', 'trigger', 'main', 9, 'trigger_2'],
      ['a condition inside a branch', 'condition', 'then', 9, null],
      ['a second condition', 'condition', 'main', 9, null],
      ['two nodes at the same place', 'reaction', 'main', 1, 'reaction_9'],
      ['two nodes with the same id', 'reaction', 'main', 9, 'reaction_1'],
      ['a reaction without an id', 'reaction', 'main', 9, null],
    ])('refuses %s', async (_name, kind, branch, position, nodeId) => {
      await expect(
        insertNode(kind, branch, position, nodeId),
      ).rejects.toThrow();
    });

    it('deletes everything of a user with the user (SEC-GDPR)', async () => {
      await migrations.query(
        `INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ('h', $1, now())`,
        [ana],
      );

      await migrations.query('DELETE FROM users WHERE id = $1', [ana]);

      const counts: { table: string; count: number }[] =
        await migrations.query(`
      SELECT 'sessions' AS table, count(*)::int AS count FROM sessions
      UNION ALL SELECT 'workflows', count(*)::int FROM workflows
      UNION ALL SELECT 'workflow_nodes', count(*)::int FROM workflow_nodes`);
      expect(counts.every((row) => row.count === 0)).toBe(true);
    });
  },
);
