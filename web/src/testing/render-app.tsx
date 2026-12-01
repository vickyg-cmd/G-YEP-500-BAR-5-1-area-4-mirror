// Test helpers: a fake server behind fetch(), and the whole app at an address.

import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { AppRoutes } from '../AppRoutes.tsx';
import { storeSession, type Session } from '../session/stored-session.ts';

export const fakeFetch = vi.fn<typeof fetch>();

/** Answers for one route ("GET /workflows"), used before the queue. */
const routeAnswers = new Map<string, () => Response>();
/** Answers for the next calls to any other route, in order. */
let queuedAnswers: (() => Response)[] = [];

export function installFakeServer() {
  beforeEach(() => {
    fakeFetch.mockReset();
    routeAnswers.clear();
    queuedAnswers = [];
    // The workflows page loads the list as soon as it opens: empty by default.
    answerRoute('GET /workflows', 200, []);
    answerRoute('GET /auth/me', 200, { id: 'user-1', email: 'ana@example.com' });
    fakeFetch.mockImplementation((address, init) => {
      const route = `${init?.method ?? 'GET'} ${pathOf(address)}`;
      const answer = routeAnswers.get(route) ?? queuedAnswers.shift();
      if (!answer) {
        return Promise.reject(new Error(`The test gave no answer for ${route}`));
      }
      return Promise.resolve(answer());
    });
    vi.stubGlobal('fetch', fakeFetch);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });
}

/** The next call to the server answers this status and JSON body. */
export function answerWith(status: number, body?: unknown) {
  queuedAnswers.push(() => buildResponse(status, body));
}

/** Every call to this route ("GET /workflows") answers this status and body. */
export function answerRoute(route: string, status: number, body?: unknown) {
  routeAnswers.set(route, () => buildResponse(status, body));
}

function buildResponse(status: number, body: unknown): Response {
  return body === undefined
    ? new Response(null, { status })
    : new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });
}

function pathOf(address: RequestInfo | URL): string {
  return String(address).replace('http://server.test/api', '');
}

export interface SentRequest {
  path: string;
  method: string;
  body: unknown;
  authorization: string | undefined;
}

/** Every request the page sent, in order. */
export function sentRequests(): SentRequest[] {
  return fakeFetch.mock.calls.map(([address, request]) => {
    const headers = (request?.headers ?? {}) as Record<string, string>;
    return {
      path: pathOf(address),
      method: request?.method ?? 'GET',
      body: typeof request?.body === 'string' ? JSON.parse(request.body) : undefined,
      authorization: headers.Authorization,
    };
  });
}

export const VALID_SESSION: Session = {
  token: 'token-of-ana',
  expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
};

export function renderApp(
  address: string,
  { session }: { session?: Session } = {},
) {
  if (session) {
    storeSession(session);
  }
  return render(
    <MemoryRouter initialEntries={[address]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}
