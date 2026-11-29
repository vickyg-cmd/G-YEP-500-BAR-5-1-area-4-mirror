import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/api-client.ts';
import { useServer } from '../session/use-server.ts';

export type ServerData<Data> =
  | { status: 'loading' }
  | { status: 'loaded'; data: Data }
  | { status: 'failed'; error: ApiError | undefined };

/**
 * Loads `path` with the session when the page opens. The second value replaces
 * the loaded data, for example with what the server answered to a change.
 */
export function useServerData<Data>(path: string) {
  const callWithSession = useServer();
  // Each answer remembers its path: an answer for another path means "loading".
  const [answer, setAnswer] = useState<{ path: string; result: ServerData<Data> }>();

  useEffect(() => {
    let isCurrent = true;
    callWithSession<Data>(path).then(
      (data) => {
        if (isCurrent) setAnswer({ path, result: { status: 'loaded', data } });
      },
      (error: unknown) => {
        if (isCurrent) {
          const apiError = error instanceof ApiError ? error : undefined;
          setAnswer({ path, result: { status: 'failed', error: apiError } });
        }
      },
    );
    return () => {
      // The page was left, or the path changed: an old answer is ignored.
      isCurrent = false;
    };
  }, [path, callWithSession]);

  const setData = useCallback((change: (data: Data) => Data) => {
    setAnswer((current) =>
      current?.result.status === 'loaded'
        ? { ...current, result: { status: 'loaded', data: change(current.result.data) } }
        : current,
    );
  }, []);

  const result: ServerData<Data> =
    answer?.path === path ? answer.result : { status: 'loading' };
  return [result, setData] as const;
}
