import { createContext, useContext } from 'react';
import type { Session } from './stored-session.ts';

export interface SessionState {
  /** The current session, or undefined when nobody is logged in. */
  session: Session | undefined;
  startSession: (session: Session) => void;
  endSession: () => void;
}

export const SessionContext = createContext<SessionState | undefined>(undefined);

export function useSession(): SessionState {
  const state = useContext(SessionContext);
  if (!state) {
    throw new Error('useSession() is used outside <SessionProvider>');
  }
  return state;
}
