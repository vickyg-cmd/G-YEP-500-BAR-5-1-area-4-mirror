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
| `/login` | log in (form in #72) |
| `/register` | create an account (form in #72) |
| `/workflows` | the user's workflows (list in #74, builder in #73) |
| `/` | sends to `/workflows` |
| anything else | page not found |

The server only accepts calls from `WEB_CLIENT_ADDRESS`, so keep it equal to the address `npm run dev` prints.

## Settings

| Variable | Used for |
|---|---|
| `VITE_SERVER_ADDRESS` | the address of the server, for example `http://localhost:8080` |

Vite writes `VITE_` variables into the page when it builds it, so anyone can read them: never put a secret in one. Without `VITE_SERVER_ADDRESS`, the page stops with a message naming it.

## Where things go

| Folder | What |
|---|---|
| `src/AppRoutes.tsx` | every page and its address. A new page is one more `<Route>` |
| `src/pages/` | one file per page. Each page starts with `<PageTitle>`: the browser tab title (WCAG 2.4.2) and its `<h1>` |
| `src/layout/` | the menu and the frame around every page |
| `src/api/api-client.ts` | `callServer()`, the only place that calls the server |
| `src/translations/english.ts` | every text shown to the user |

### Calling the server

```ts
import { ApiError, callServer } from '../api/api-client.ts';

const session = await callServer<{ token: string; expiresAt: string }>('/auth/login', {
  method: 'POST',
  body: { email, password },
});
await callServer('/workflows', { sessionToken: session.token });
```

When the server answers an error, `callServer` throws an `ApiError` with `statusCode`, `message` and `fieldErrors`. For a `400`, `fieldErrors` holds one `{ path, message }` per field (the server's error shape), so a form can show each message next to its field.

### Texts

A page never writes a text itself. It reads it from `english.ts`:

```tsx
const texts = useTexts();
return <button>{texts.loginPage.submit}</button>;
```

Add the text to `english.ts` first. The second language (FIN-22) will be a file `const french: Texts = { ... }`: if a text is missing or misspelled there, the build fails instead of showing a broken text.

## Check

```sh
npm run lint
npm test
npm run build
```

The tests replace `fetch` with a fake, so they need no running server.
