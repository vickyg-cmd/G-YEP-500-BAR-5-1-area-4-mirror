import { Logger } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { createApplication } from '../../src/create-application.js';
import { WorkflowEngine } from '../../src/engine/workflow-engine.js';
import { InMemoryHandledEventsRepository } from '../../src/hooks/in-memory-handled-events.repository.js';
import { HookScheduler } from '../../src/hooks/hook-scheduler.js';
import { NodeRegistry } from '../../src/nodes/node-registry.js';
import { InMemoryRunsRepository } from '../../src/runs/in-memory-runs.repository.js';
import { InMemoryWorkflowsRepository } from '../../src/workflows/in-memory-workflows.repository.js';
import {
  OAuthTokenService,
  ServiceNotConnectedError,
} from '../../src/oauth/oauth-token.service.js';
import {
  SERVICE_TOKENS_REPOSITORY,
  type ServiceTokensRepository,
} from '../../src/oauth/service-tokens.repository.js';

// No real provider: fetch is replaced, so these tests only check our side.

let application: NestExpressApplication;
let providerFetch: ReturnType<typeof vi.fn>;
let logged: string[];

function providerAnswers(body: object, status = 200) {
  providerFetch.mockImplementation(() =>
    Promise.resolve(new Response(JSON.stringify(body), { status })),
  );
}

beforeEach(async () => {
  vi.stubEnv('WEB_CLIENT_ADDRESS', 'http://localhost:5173');
  vi.stubEnv('DROPBOX_CLIENT_ID', 'client-id');
  vi.stubEnv('DROPBOX_CLIENT_SECRET', 'client-secret');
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

describe('the token service', () => {
  const expired = () => new Date(Date.now() - 1000);

  async function connected(refreshToken: string | undefined) {
    const service = application.get(OAuthTokenService);
    await service.saveToken('user-1', 'dropbox', {
      accessToken: 'old-access',
      refreshToken,
      expiresAt: expired(),
    });
    return service;
  }

  it('refreshes an expired token without the caller seeing it', async () => {
    const service = await connected('refresh-1');
    providerAnswers({ access_token: 'new-access', expires_in: 3600 });

    await expect(service.getToken('user-1', 'dropbox')).resolves.toBe(
      'new-access',
    );
    await expect(service.getToken('user-1', 'dropbox')).resolves.toBe(
      'new-access',
    );
    expect(providerFetch).toHaveBeenCalledTimes(1);
    expect(logged.join('\n')).not.toMatch(/old-access|new-access|refresh-1/);
  });

  it('refreshes once for calls made together', async () => {
    const service = await connected('refresh-1');
    providerAnswers({ access_token: 'new-access', expires_in: 3600 });

    const tokens = await Promise.all(
      [1, 2, 3].map(() => service.getToken('user-1', 'dropbox')),
    );

    expect(tokens).toEqual(['new-access', 'new-access', 'new-access']);
    expect(providerFetch).toHaveBeenCalledTimes(1);
  });

  it('keeps the newest refresh token, or the old one if none is sent', async () => {
    const service = await connected('refresh-1');
    const sent = () =>
      new URLSearchParams(
        (providerFetch.mock.lastCall![1] as RequestInit).body as string,
      ).get('refresh_token');

    providerAnswers({ access_token: 'a', expires_in: 0 });
    await service.getToken('user-1', 'dropbox');
    providerAnswers({
      access_token: 'b',
      refresh_token: 'refresh-2',
      expires_in: 0,
    });
    await service.getToken('user-1', 'dropbox');
    expect(sent()).toBe('refresh-1');
    await service.getToken('user-1', 'dropbox');
    expect(sent()).toBe('refresh-2');
  });

  it('asks to connect again when there is nothing to refresh with', async () => {
    const service = await connected(undefined);

    await expect(service.getToken('user-1', 'dropbox')).rejects.toBeInstanceOf(
      ServiceNotConnectedError,
    );
    await expect(service.getToken('user-2', 'dropbox')).rejects.toBeInstanceOf(
      ServiceNotConnectedError,
    );
  });

  it('keeps the stored token when a refresh fails', async () => {
    const service = await connected('refresh-1');
    const repository = application.get<ServiceTokensRepository>(
      SERVICE_TOKENS_REPOSITORY,
      { strict: false },
    );
    const before = await repository.findToken('user-1', 'dropbox');
    providerAnswers({ error: 'invalid_grant' }, 400);

    await expect(service.getToken('user-1', 'dropbox')).rejects.toThrow(
      'invalid_grant',
    );
    await expect(repository.findToken('user-1', 'dropbox')).resolves.toEqual(
      before,
    );
  });
});

describe('a node asking for a token', () => {
  it("gets the token of the workflow's owner only", async () => {
    let seen: Promise<string> | undefined;
    const registry = new NodeRegistry([
      {
        id: 'fake',
        name: 'Fake',
        description: 'Reads a token',
        nodeTypes: [
          {
            id: 'fake.trigger',
            kind: 'trigger',
            description: 'Asks for a token',
            parameters: {},
            publishes: [],
            validateParameters: () => [],
            execute: (_params, context) => {
              seen = context.getToken!('github');
              return Promise.resolve([]);
            },
          },
        ],
      },
    ]);
    const workflows = new InMemoryWorkflowsRepository();
    await workflows.createWorkflow({
      ownerId: 'ana',
      name: 'Ana',
      definition: {
        trigger: { id: 'trigger', type: 'fake.trigger', params: {} },
        steps: [],
      },
    });
    const tokens = application.get(OAuthTokenService);
    for (const [userId, accessToken] of [
      ['ana', 'of-ana'],
      ['bob', 'of-bob'],
    ] as const) {
      await tokens.saveToken(userId, 'github', {
        accessToken,
        refreshToken: undefined,
        expiresAt: undefined,
      });
    }

    await new HookScheduler(
      workflows,
      new InMemoryHandledEventsRepository(),
      new InMemoryRunsRepository(),
      registry,
      new WorkflowEngine(registry),
      undefined,
      tokens,
    ).checkAllWorkflows(new Date());

    await expect(seen).resolves.toBe('of-ana');
  });
});
