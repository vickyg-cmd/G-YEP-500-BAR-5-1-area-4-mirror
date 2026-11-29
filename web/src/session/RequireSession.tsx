import { Navigate, Outlet, useLocation } from 'react-router';
import { useSession } from './session-context.ts';

/** Wraps the pages that need a session. Without one, it sends to /login. */
export function RequireSession() {
  const { session } = useSession();
  const location = useLocation();
  if (!session) {
    return (
      <Navigate to="/login" replace state={{ from: location.pathname }} />
    );
  }
  return <Outlet />;
}
