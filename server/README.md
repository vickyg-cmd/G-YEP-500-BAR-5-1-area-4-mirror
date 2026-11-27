# Server

NestJS application server. The web client goes in `web/` and the mobile client in `mobile/`, next to this folder.

## Run

Copy `../.env.example` to `../.env`, then from `server/`:

```sh
npm install
npm run build
node --env-file=../.env dist/main.js
curl localhost:8080/ping    # {"status":"ok"}
```

## Accounts

| Route | Needs a session | Answers |
|---|---|---|
| `POST /auth/register` `{ "email", "password" }` | no | `201 { id, email }`, or `400` (email already used, invalid email, password shorter than 8 or longer than 128 characters, unknown field) |
| `POST /auth/login` `{ "email", "password" }` | no | `200 { token, expiresAt }`, or `401 Invalid email or password` |
| `GET /auth/me` | yes | `200 { id, email }` |
| `POST /auth/logout` | yes | `204`: this token stops working, the other devices stay logged in |

A session is sent as `Authorization: Bearer <token>` and lasts 7 days. Every route needs one unless it is marked `@PublicRoute()`, so a new route is protected by default. Passwords are hashed with argon2id ([research 01](../docs/research/01-password-hashing.md)), and only the SHA-256 of each token is stored ([research 02](../docs/research/02-session-token.md)).

Users and sessions are kept in memory until the database (#56) is merged: they are lost when the server stops.

```sh
curl -i -X POST localhost:8080/auth/register -H 'Content-Type: application/json' \
  -d '{"email":"ana@example.com","password":"correct horse battery staple"}'
TOKEN=$(curl -s -X POST localhost:8080/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"ana@example.com","password":"correct horse battery staple"}' | node -p 'JSON.parse(require("fs").readFileSync(0)).token')
curl -i localhost:8080/auth/me                                   # 401
curl -i localhost:8080/auth/me -H "Authorization: Bearer $TOKEN"  # 200
```

## Workflows: what is checked when one is saved

`validateWorkflow(body, catalogue)` in `src/workflows/definition/` is a pure function: no NestJS and no database. It receives the raw JSON body and returns every problem with its path, for example `steps[1].params.message`. The catalogue comes from the node registry (#61): for each node type, its `kind` (trigger or reaction), its parameters with `required`, and the keys it publishes. The condition is not a node type: it is the `condition` field of the workflow.

```json
{
  "trigger":   { "id": "trigger", "type": "gmail.new_mail", "params": {} },
  "steps":     [ { "id": "save_mail", "type": "drive.store", "params": { "name": "{{ trigger.subject }}.txt" } } ],
  "condition": { "left": "trigger.subject", "operator": "contains", "right": "invoice",
                 "then": [ ], "else": [ ] }
}
```

| Rule | Decision |
|---|---|
| shape | one trigger, then a linear chain of reactions (`steps`), then at most one `condition`. A branch only holds reactions, so conditions are not nested, and nothing comes after the branches, so they never merge |
| number of reactions | at least one, in the steps or a branch. No maximum |
| empty branch | **one** empty branch is valid: the condition works as a filter ("only if the subject contains invoice"). **Two** empty branches are refused, because the condition would do nothing |
| condition | `<key path> equals\|contains <literal>`. The literal holds no placeholder |
| ids | the trigger is always `trigger`. Other ids: `[a-z][a-z0-9_]*`, at most 32 characters, unique in the workflow |
| `{{ node.key }}` | the node must run earlier on the same path (a branch never reads the other branch), and must publish that key. Anything else is refused with the path of the parameter |
| params | only those the node type declares, each a string. Required ones must be present |
| unknown fields | refused everywhere, `__proto__` included |

`substitute()` replaces `{{ node.key }}` at run time, for the engine (#64). It inserts each value as text, in one pass, and never evaluates it.

Why these choices, the 25 hostile placeholders that are refused, and the mutation testing score are in [research 04](../docs/research/04-workflow-validation.md).

## Check

```sh
npm run lint
npm test
npm run build
```

## Docker

```sh
docker build -t area-server .
docker run --rm -p 8080:8080 -e PORT=8080 -e WEB_CLIENT_ADDRESS=http://localhost:5173 area-server
```
