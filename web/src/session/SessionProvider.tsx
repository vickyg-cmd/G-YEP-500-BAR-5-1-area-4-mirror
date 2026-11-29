import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { SessionContext } from './session-context.ts';
import {
  forgetStoredSession,
  readStoredSession,
  storeSession,
  type Session,
} from './stored-session.ts';

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(readStoredSession);

  const startSession = useCallback((newSession: Session) => {
    storeSession(newSession);
    setSession(newSession);
  }, []);

  const endSession = useCallback(() => {
    forgetStoredSession();
    setSession(undefined);
  }, []);

  const state = useMemo(
    () => ({ session, startSession, endSession }),
    [session, startSession, endSession],
  );
  return <SessionContext value={state}>{children}</SessionContext>;
}
