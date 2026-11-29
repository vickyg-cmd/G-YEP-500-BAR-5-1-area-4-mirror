// Where the session token is kept between pages: sessionStorage (research 09).
// It survives a reload, and the browser forgets it when the tab is closed.

export interface Session {
  token: string;
  /** ISO date, as the server sends it. */
  expiresAt: string;
}

const STORAGE_KEY = 'area.session';

/** The stored session, or undefined when there is none or it has expired. */
export function readStoredSession(): Session | undefined {
  const stored = parseSession(sessionStorage.getItem(STORAGE_KEY));
  if (stored && Date.parse(stored.expiresAt) > Date.now()) {
    return stored;
  }
  forgetStoredSession();
  return undefined;
}

export function storeSession(session: Session): void {
  sessionStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ token: session.token, expiresAt: session.expiresAt }),
  );
}

export function forgetStoredSession(): void {
  sessionStorage.removeItem(STORAGE_KEY);
}

function parseSession(text: string | null): Session | undefined {
  if (text === null) {
    return undefined;
  }
  try {
    const value = JSON.parse(text) as Partial<Session>;
    if (typeof value.token === 'string' && typeof value.expiresAt === 'string') {
      return { token: value.token, expiresAt: value.expiresAt };
    }
  } catch {
    // Not JSON: treated as no session.
  }
  return undefined;
}
