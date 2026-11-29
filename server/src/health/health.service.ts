import { Injectable } from '@nestjs/common';
import * as net from 'node:net';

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

@Injectable()
export class HealthService {
  async check(): Promise<HealthStatus> {
    const host = process.env.DB_HOST ?? 'localhost';
    const port = Number(process.env.DB_PORT ?? 5432);

    const dbUp = await checkTcp(host, port);

    const dependencies: Record<string, DependencyStatus> = {
      database: { status: dbUp ? 'up' : 'down', required: true },
    };

    const allRequiredUp = Object.values(dependencies)
      .filter((d) => d.required)
      .every((d) => d.status === 'up');

    return { status: allRequiredUp ? 'ok' : 'error', dependencies };
  }
}
