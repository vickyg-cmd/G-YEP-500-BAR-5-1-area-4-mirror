import { Injectable } from '@nestjs/common';
import * as net from 'node:net';
import { HookScheduler } from '../hooks/hook-scheduler.js';
import { OAUTH_PROVIDERS } from '../oauth/oauth-providers.js';

export interface DependencyStatus {
  status: 'up' | 'down';
  required: boolean;
}

export interface HealthStatus {
  status: 'ok' | 'error';
  dependencies: Record<string, DependencyStatus>;
}

const TIMEOUT_MS = 900;

function checkTcp(host: string, port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    const done = (result: boolean) => {
      socket.destroy();
      resolve(result);
    };
    socket.setTimeout(TIMEOUT_MS);
    socket.once('connect', () => done(true));
    socket.once('error', () => done(false));
    socket.once('timeout', () => done(false));
    socket.connect(port, host);
  });
}

function checkTcpFromUrl(urlString: string): Promise<boolean> {
  const url = new URL(urlString);
  const port = url.port ? Number(url.port) : (url.protocol === 'https:' ? 443 : 80);
  return checkTcp(url.hostname, port);
}

@Injectable()
export class HealthService {
  constructor(private readonly scheduler: HookScheduler) {}

  async check(): Promise<HealthStatus> {
    const dbHost = process.env.DB_HOST ?? 'localhost';
    const dbPort = Number(process.env.DB_PORT ?? 5432);

    const configuredProviders = OAUTH_PROVIDERS.filter((p) => {
      const prefix = p.id.toUpperCase();
      return (
        process.env[`${prefix}_CLIENT_ID`] &&
        process.env[`${prefix}_CLIENT_SECRET`]
      );
    });

    const checks: Promise<boolean>[] = [
      checkTcp(dbHost, dbPort),
      ...configuredProviders.map((p) => checkTcpFromUrl(p.authorizeUrl)),
    ];

    const results = await Promise.all(checks);

    const dependencies: Record<string, DependencyStatus> = {
      database: { status: results[0] ? 'up' : 'down', required: true },
    };

    for (let i = 0; i < configuredProviders.length; i++) {
      dependencies[configuredProviders[i].id] = {
        status: results[i + 1] ? 'up' : 'down',
        required: false,
      };
    }

    const { running } = this.scheduler.getStatus();
    dependencies.hook_runner = { status: running ? 'up' : 'down', required: false };

    const allRequiredUp = Object.values(dependencies)
      .filter((d) => d.required)
      .every((d) => d.status === 'up');

    return { status: allRequiredUp ? 'ok' : 'error', dependencies };
  }
}
