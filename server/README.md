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

## Database

### First-time setup

1. Start PostgreSQL (or `docker compose up db` once Compose is ready).
2. Create the limited server user as the PostgreSQL administrator:
   ```sh
   DB_PASSWORD=change_me psql -U postgres -f database/init-db-user.sql
   ```
3. Create the application database and the test database:
   ```sh
   psql -U postgres -c "CREATE DATABASE area;"
   psql -U postgres -c "CREATE DATABASE area_test;"
   ```

### Migrations

Each feature slice owns its own migration. Add a new one with:

```sh
npm run migration:generate src/migrations/<DescriptiveName>
```

Run all pending migrations:

```sh
npm run migration:run
```

Migrations also run automatically at server start-up (`migrationsRun: true`).

### Convention: foreign keys

Every table that belongs to a user must declare its foreign key with `ON DELETE CASCADE` so that deleting a user removes all their data without extra code:

```sql
user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE
```

This is required by the SEC-GDPR feature. If a table must survive its user being deleted, document the exception and the reason in the migration file.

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

## Workflow API

Every route needs a session, and only reaches the workflows of that session's user.

| Route | Answers |
|---|---|
| `POST /workflows` `{ "name", "definition" }` | `201` the workflow, enabled. `400` if the definition breaks a rule below, with the path of each problem |
| `GET /workflows` | `200` the user's workflows, oldest first, without their definitions |
| `GET /workflows/:id` | `200` the whole workflow |
| `PATCH /workflows/:id` `{ "enabled": false }` | `200` the workflow, disabled (or enabled with `true`) |
| `GET /workflows/:id/runs` | `200` its runs, most recent first |

With `$TOKEN` from the login example above:

```sh
AUTH="Authorization: Bearer $TOKEN"
curl -i -X POST localhost:8080/workflows -H "$AUTH" -H 'Content-Type: application/json' -d '{
  "name": "Every 5 minutes",
  "definition": {
    "trigger": { "id": "trigger", "type": "timer.every_minutes", "params": { "minutes": "5" } },
    "steps": [ { "id": "first_task", "type": "todoist.create_task",
                 "params": { "content": "Fired on {{ trigger.weekday }}" } } ] } }'
curl -i localhost:8080/workflows -H "$AUTH"
curl -i -X PATCH localhost:8080/workflows/<id> -H "$AUTH" -H 'Content-Type: application/json' -d '{"enabled":false}'
```

Replace `trigger.weekday` with `trigger.password` and the save is refused: the trigger does not publish that key.

Another user's workflow answers `404 Workflow not found`, exactly like one that does not exist, so an id does not tell whether it exists. An id that is not a UUID is a `400`.

**Kept in memory for now, waiting for the other parts:** workflows until the database (#56), runs until the engine (#64) and run records (#67), so every history is empty. The node types come from a stand-in list in `src/workflows/node-catalogue.ts` (a Timer trigger and a Todoist reaction) until the registry (#61) replaces it.

## API description (OpenAPI)

With the server running: the browsable page is at `localhost:8080/docs`, and the JSON description at `localhost:8080/docs/openapi.json`. It covers every route, with its `400`, `401` and `404` answers, and is the contract for the web and mobile clients.

It is built from decorators (`@ApiProperty`, `@ApiOkResponse`...), so a forgotten decorator would make it wrong. `test/openapi.spec.ts` fails when:
- a route exists in the code but not in the description, or the other way round;
- a body field is validated by the server but missing from the description, or described but refused by the server, or its "required" differs;
- a protected route does not document its `401` and token, a route with a body or an id its `400`, or a route with an id its `404`.

To see it fail, remove the `@ApiProperty` of `password` in `src/auth/credentials.dto.ts` and run `npm test`.

## Errors

Every error has the same JSON shape, for both clients:

```json
{ "statusCode": 400, "error": "Bad Request", "message": "Invalid workflow",
  "errors": [ { "path": "definition.steps[0].params.content", "message": "..." } ] }
```

`errors` only comes with a `400`, one entry per problem, so a form can show each message next to its field. `401` and `404` have `statusCode`, `error` and `message`.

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
