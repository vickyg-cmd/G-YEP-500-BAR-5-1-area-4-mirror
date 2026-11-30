# Web client

React with Vite and TypeScript (ADR 0001). The router is React Router and the texts are a typed dictionary: why, with measurements, in [research 08](../docs/research/08-web-routing-and-translations.md).

## Run

Copy `../.env.example` to `../.env` (the web client and the server share it), start the server (see `../server/README.md`), then from `web/`:

```sh
npm install
npm run dev     # http://localhost:5173
```

| Address | Page |
|---|---|
| `/login` | log in |
| `/register` | create an account, then log in |
| `/workflows` | the user's workflows, each with its state and an enable or disable button, and a link to the builder. Needs a session |
| `/workflows/new` | the builder: create a workflow. Needs a session |
| `/workflows/:id` | one workflow: its state, its runs, and for each run what every node received and produced. Needs a session |
| `/` | sends to `/workflows` |
| anything else | page not found |

The server only accepts calls from `WEB_CLIENT_ADDRESS`, so keep it equal to the address `npm run dev` prints.

## Settings

| Variable | Used for |
|---|---|
| `VITE_SERVER_ADDRESS` | the address of the server, for example `http://localhost:8080`. A path is kept: `http://host/api` calls `http://host/api/ping` |

Vite writes `VITE_` variables into the page when it builds it, so anyone can read them: never put a secret in one.

Without `VITE_SERVER_ADDRESS`, the build still passes, because CI builds without a `.env` file. The page then stays blank, and the browser console shows `VITE_SERVER_ADDRESS is not set`. If the page is blank, open the console first.

## Where things go

| Folder | What |
|---|---|
| `src/AppRoutes.tsx` | every page and its address. A new page is one more `<Route>` |
| `src/pages/` | one file per page. Each page starts with `<PageTitle>` |
| `src/components/` | small parts used by several pages. `PageTitle`: the browser tab title (WCAG 2.4.2) and the `<h1>` |
| `src/layout/` | the menu and the frame around every page |
| `src/api/api-client.ts` | `callServer()`, the only place that calls the server |
| `src/api/api-error.ts` | `ApiError`, the one kind of error `callServer()` throws |
| `src/catalogue/` | `about.json`: the Services, Actions and REActions the server offers |
| `src/builder/` | the parts of the workflow builder |
| `src/translations/english.ts` | every text shown to the user |

### The workflow builder

`/workflows/new` is one form, with the steps as a list. Why this form and not a canvas or a wizard: [ADR 0006](../docs/adr/0006-workflow-builder.md).

| File | What |
|---|---|
| `pages/WorkflowBuilderPage.tsx` | loads `about.json` with `useServerData()`, then shows the form |
| `builder/WorkflowBuilderForm.tsx` | the form: it holds the workflow being built and saves it with `useServer()`, so the session token is sent |
| `builder/workflow-draft.ts` | the form's data, and pure functions: the request sent to `POST /workflows`, the `{{ node.key }}` values each node can use |
| `builder/NodeFields.tsx` | one trigger or REAction: its type, its parameters, the values it can use and what it offers |
| `builder/ReactionList.tsx` | a list of REActions with "add" and "remove": the steps, or one branch of the condition |
| `builder/ConditionFields.tsx` | the optional condition and its two branches |
| `builder/SaveErrorSummary.tsx` | the list of everything the server refused, at the top of the form |

The Actions and REActions come only from `about.json`. Each field's `id` is the path the server uses in its errors, such as `definition.steps[0].params.content`, so a `400` is shown next to its field.

### Calling the server

```ts
import { callServer } from '../api/api-client.ts';

const session = await callServer<{ token: string; expiresAt: string }>('/auth/login', {
  method: 'POST',
  body: { email, password },
});
await callServer('/workflows', { sessionToken: session.token });
```

Every failure is an `ApiError`, with `statusCode`, `message` and `fieldErrors`, so a page handles only one kind of error:

| `statusCode` | Meaning | `fieldErrors` |
|---|---|---|
| `400` | a field is wrong | one `{ path, message }` per field (the server's error shape), to show next to each field |
| `401`, `404`, ... | the server refused | empty |
| `0` (`SERVER_UNREACHABLE_STATUS`) | the server cannot be reached: it is stopped, or the address is wrong | empty |

### The session

After login, the token is kept in `sessionStorage` (`src/session/stored-session.ts`): it survives a reload, and the browser forgets it when the tab is closed. Why not `localStorage`, memory or a cookie, with an experiment: [research 09](../docs/research/09-web-session-storage.md).

| Need | Use |
|---|---|
| a page that needs a session | put its `<Route>` inside `<RequireSession />` in `AppRoutes.tsx`: without a session, it sends to `/login`, then back after login |
| call the server as the user | `const callWithSession = useServer();` then `await callWithSession('/workflows')`: the token is added. A `401` forgets the session and opens `/login` |
| who is logged in | `const { session } = useSession();` |

"Log out" in the menu deletes the session on the server too, so the token stops working everywhere.

### Texts

A page never writes a text itself. It reads it from `english.ts`:

```tsx
const texts = useTexts();
return <button>{texts.loginPage.submit}</button>;
```

Add the text to `english.ts` first. The second language (FIN-21) will be a file `const french: Texts = { ... }`: if a text is missing or misspelled there, the build fails instead of showing a broken text.

## Check

```sh
npm run lint
npm test
npm run build
```

The tests replace `fetch` with a fake, so they need no running server.

## Docker

```sh
docker build --build-arg VITE_SERVER_ADDRESS=http://localhost:8080 -t area-web .
docker run --rm -p 5173:5173 area-web     # http://localhost:5173
```

The image has two steps. The first builds the page with Node. The second only holds the built page, served by nginx on port 5173 as a non-root user, so the final image has no sources and no development tools.

- `VITE_SERVER_ADDRESS` is a **build argument**, not a setting read when the container starts: Vite writes it into the page when it builds. To change the server address, build the image again. Without it, the build stops with a message naming it.
- Every address that is not a file answers `index.html` (`nginx.conf`), so opening or reloading `/workflows/new` shows the page instead of a 404.
- The port stays 5173, so `WEB_CLIENT_ADDRESS` (the only website the server accepts) does not change between `npm run dev` and Docker.
