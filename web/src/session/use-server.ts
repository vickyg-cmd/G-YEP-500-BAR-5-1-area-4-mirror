import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { callServer, type RequestOptions } from '../api/api-client.ts';
import { ApiError } from '../api/api-error.ts';
import { useSession } from './session-context.ts';

export interface LoginPageState {
  /** The page to go back to after logging in. */
  from?: string;
  /** True when the server refused the token, so the page says why. */
  sessionEnded?: boolean;
}

/**
 * callServer() with the session token added. When the server answers 401,
 * the token is no longer valid (expired, logged out elsewhere, user deleted):
 * the session is forgotten and the user is sent to /login.
 */
export function useServer() {
  const { session, endSession } = useSession();
  const navigate = useNavigate();
  const location = useLocation();

  return useCallback(
    async <ResponseBody>(
      path: string,
      options: Omit<RequestOptions, 'sessionToken'> = {},
    ): Promise<ResponseBody> => {
      try {
        return await callServer<ResponseBody>(path, {
          ...options,
          sessionToken: session?.token,
        });
      } catch (error) {
        if (error instanceof ApiError && error.statusCode === 401) {
          endSession();
          const state: LoginPageState = {
            from: location.pathname,
            sessionEnded: true,
          };
          void navigate('/login', { replace: true, state });
        }
        throw error;
      }
    },
    [session, endSession, navigate, location.pathname],
  );
}
