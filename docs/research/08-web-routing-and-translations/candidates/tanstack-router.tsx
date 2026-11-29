import {
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router';
import { createRoot } from 'react-dom/client';

const rootRoute = createRootRoute({
  component: () => (
    <>
      <nav>
        <Link to="/login">Log in</Link>
        <Link to="/register">Register</Link>
        <Link to="/workflows">Workflows</Link>
      </nav>
      <Outlet />
    </>
  ),
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  component: () => <h1>Log in</h1>,
});
const registerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/register',
  component: () => <h1>Register</h1>,
});
const workflowsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/workflows',
  component: () => <h1>Workflows</h1>,
});

const router = createRouter({
  routeTree: rootRoute.addChildren([loginRoute, registerRoute, workflowsRoute]),
});

createRoot(document.getElementById('root')!).render(
  <RouterProvider router={router} />,
);
