// Test helpers: a fake server behind fetch(), and the whole app at an address.

import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { AppRoutes } from '../AppRoutes.tsx';
import { storeSession, type Session } from '../session/stored-session.ts';

export const fakeFetch = vi.fn<typeof fetch>();

export function installFakeServer() {
  beforeEach(() => {
    fakeFetch.mockReset();
    vi.stubGlobal('fetch', fakeFetch);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });
}

/** The next call to the server answers this status and JSON body. */
export function answerWith(status: number, body?: unknown) {
  fakeFetch.mockResolvedValueOnce(
    body === undefined
      ? new Response(null, { status })
      : new Response(JSON.stringify(body), {
          status,
          headers: { 'Content-Type': 'application/json' },
        }),
  );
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
      path: String(address).replace('http://server.test/api', ''),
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
