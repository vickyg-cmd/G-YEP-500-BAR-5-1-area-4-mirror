# Server

NestJS application server. The web client goes in `web/` and the mobile client in `mobile/`, next to this folder.

## Run with Docker Compose (recommended)

Copy `../.env.example` to `../.env`, fill in the passwords, then from the **repo root**:

```sh
docker compose up           # database, migrations, server and web
curl localhost:8080/ping    # {"status":"ok"}
```

The `migrate` service runs the migrations as the migration user, then stops.
The server starts only when it has succeeded, so it never starts without its
tables. It runs at every `up` and does nothing when the tables are up to date.

If a PostgreSQL already runs on the machine, it holds port 5432 and the
database container cannot start: stop it first (on macOS with Homebrew:
`brew services stop postgresql@16`).

| Service | Port |
|---------|------|
| Server  | 8080 (or `PORT` in `.env`) |
| Database | 5432 (on 127.0.0.1 only) |
| Web | 5173 |

## Run locally (without Docker)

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
2. Create the application database and the test database:
   ```sh
   psql -U postgres -c "CREATE DATABASE area;"
   psql -U postgres -c "CREATE DATABASE area_test;"
   ```
3. Create the limited server user, with its rights on both databases:
   ```sh
   psql -U postgres -v DB_PASSWORD=change_me -d area -f database/init-db-user.sql
   psql -U postgres -v DB_PASSWORD=change_me -d area_test -f database/init-db-user.sql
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

### What is stored

| Table | Holds | Repository |
|---|---|---|
| `users` | email, password hash | `PostgresUsersRepository` |
| `sessions` | SHA-256 of each session token, its user, when it expires | `PostgresSessionsRepository` |
| `workflows` | name, owner, enabled | `PostgresWorkflowsRepository` |
| `workflow_nodes` | one row per node: trigger, reactions, condition, with `branch` (main, then, else) and `position` (research 03) | `PostgresWorkflowsRepository` |
| `runs` | one row per run: its workflow, start and end, outcome, and what each node received and produced | `PostgresRunsRepository` |
| `handled_events` | the events each workflow already handled, so a restart does not run them again | `PostgresHandledEventsRepository` |
| `service_tokens` | the OAuth2 tokens of each user for each connected service, encrypted ([how](../docs/token-encryption.md)) | `PostgresServiceTokensRepository` |

The tables of `workflow_nodes` refuse a broken workflow even if our validation has a bug: a second trigger, a trigger that is not first, a condition inside a branch, two nodes at the same place or with the same id.

Without `DB_HOST`, the server keeps everything in memory instead (`src/database/choose-repository.ts`): this is how `npm test` runs with no database.

The repository tests in `test/database/` run the same rules on both versions. The PostgreSQL ones run only with a test database:

```sh
docker compose up -d db
node --env-file=../.env node_modules/vitest/vitest.mjs run
```

They create the tables as the migration user and use the limited `area_server` user, as in production. No test can reach the real database, even with `DB_HOST` set: `test/setup.ts` hides it, and refuses a `TEST_DB_NAME` equal to `DB_NAME`.

Docker Compose creates `area_test` in a new volume. In a volume made before, create it once:

```sh
docker compose up -d db
docker compose exec db bash /docker-entrypoint-initdb.d/01-init-db-user.sh
```

### Convention: foreign keys

Every table that belongs to a user must declare its foreign key with `ON DELETE CASCADE` so that deleting a user removes all their data without extra code:

```sql
user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE
```

This is required by the SEC-GDPR feature. If a table must survive its user being deleted, document the exception and the reason in the migration file.

## Accounts

| Route | Needs a session | Answers |
|---|---|---|
| `POST /auth/register` `{ "email", "password" }` | no | `201 { id, email }`, or `400` (email already used, invalid email, password shorter than 15 or longer than 128 characters, unknown field) |
| `POST /auth/login` `{ "email", "password" }` | no | `200 { token, expiresAt }`, or `401 Invalid email or password` |
| `GET /auth/me` | yes | `200 { id, email }` |
| `GET /auth/me/export` | yes | `200`: all the data of the user as a JSON file, without any secret |
| `DELETE /auth/me` | yes | `200 { notRevoked }`: the account and all its data are deleted, and its access to each service revoked. `notRevoked` lists the services that did not confirm |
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

Run records are deleted after `RUN_RETENTION_IN_DAYS` days (90 by default). What is stored about a user, why and for how long: [data inventory](../docs/data-inventory.md).

## Connecting a service (OAuth2)

With a database, the server needs `TOKEN_ENCRYPTION_KEY` in `.env` to encrypt the tokens (`openssl rand -base64 32`), and does not start without it. How, and how to change the key: [token encryption](../docs/token-encryption.md).

A service can be connected when the server has `<SERVICE>_CLIENT_ID` and `<SERVICE>_CLIENT_SECRET` (`GITHUB`, `DROPBOX`, `NOTION`, `TODOIST`). Register each app with the callback address `<OAUTH_CALLBACK_BASE_ADDRESS>/oauth/<service>/callback`, by default `http://localhost:<PORT>/oauth/<service>/callback`.

**Notion:** register a public integration with the "read content" and "insert content" capabilities. When connecting, the user chooses the pages AREA can see: a database left out answers "not shared with AREA". A database with several data sources is not supported by the API version we use (`2022-06-28`).

| Step | Call | Session |
|---|---|---|
| 1 | `GET /services`: which services exist, are available and are connected | yes |
| 2 | `POST /services/<service>/authorization` `{ "redirectTo" }` answers the `url` to send the browser to | yes |
| 3 | the provider sends the browser to `GET /oauth/<service>/callback`, which redirects to `redirectTo?service=…&code=…&state=…`, or `&error=not_connected` | no |
| 4 | the page calls `POST /services/<service>/connection` `{ "code", "state" }`, then removes them from its address | yes |

Step 4 needs the session of the user who did step 2, so a link made by someone else cannot attach your account to theirs. A `state` works once, for ten minutes, and is kept in memory.

**Allow list of redirect targets.** `redirectTo` must be exactly one of the addresses in `OAUTH_ALLOWED_REDIRECTS` (comma-separated), by default only `<WEB_CLIENT_ADDRESS>/services`. Whole strings are compared: another port, a trailing slash or an added query is refused.

**Using a token in a node.** `await context.getToken!('github')` gives a token of the workflow's owner that works now: an expired one is refreshed first. It fails if the owner has not connected the service. Tokens are never logged and no route returns them.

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

**Kept in memory for now, waiting for the other parts:** workflows until the database (#56), runs until the engine (#64) and run records (#67), so every history is empty. The Timer Actions fire (see Hooks below), but `todoist.create_task` does nothing yet: its code comes with #66.

## Services, Actions and REActions

`GET /about.json` needs no session. It lists what this server offers, so the clients hard-code no catalogue:

```json
{ "version": 1, "services": [ {
  "id": "todoist", "name": "Todoist", "description": "A to-do list.",
  "actions": [],
  "reactions": [ {
    "id": "todoist.create_task", "description": "Create a task",
    "parameters": [ { "name": "content", "description": "Text of the task", "required": true } ],
    "publishes": ["task_id", "url"] } ] } ] }
```

Adding a node type does not change this shape. If the shape changes, `version` goes up.

### Adding a node type

Every Action and REAction follows the interface in [`src/nodes/node-type.ts`](src/nodes/node-type.ts):

| Part | What it is |
|---|---|
| `id`, `kind`, `description` | `<service>.<name>`, then `trigger` (an Action) or `reaction` |
| `parameters` | what the user fills in, each with a description and `required` |
| `publishes` | the keys later nodes read as `{{ <node id>.<key> }}` |
| `validateParameters` | checks the plain values when a workflow is saved. Empty required values are already refused |
| `execute` | an Action answers the events it found, each with an id that stays the same for the same event. A REAction does its work and answers a value for each published key |

1. Add the node type to its file in `src/nodes/services/`.
2. For a new service, also create that file and add one line to [`src/nodes/registered-services.ts`](src/nodes/registered-services.ts).

Nothing else changes: saving a workflow and `about.json` read the same registry. A wrong declaration (an id used twice, an id that does not start with its service) stops the server at start-up.

The condition is not a node type. It is the `condition` field of a workflow, run by the engine.

## Metrics

`GET /metrics` gives the run records in the Prometheus text format. The run history of the clients and these values read the same store.

| Metric | What |
|---|---|
| `area_runs{outcome}` | runs that succeeded, failed or are running |
| `area_run_failure_ratio` | failed runs among the finished runs, 0 to 1 |
| `area_run_duration_seconds_average` | average time of a finished run |
| `area_workflow_failed_runs{workflow_id}` | failed runs of each workflow that has failed |

The route needs no session, because Prometheus has none. It shows counts and workflow ids, never names, owners or run contents; anyone who can reach the server can read them. If the run records do not answer within 800 ms, the answer is a 503.

With Docker Compose, `prometheus` reads this route every 5 seconds and `grafana` shows the dashboard of `monitoring/grafana/` at http://localhost:3000.

## How a workflow runs

`WorkflowEngine.run(workflow, values, context)` in `src/engine/` runs a saved workflow once its Action has fired. `values` is what the Action published. The engine answers the outcome and what each node received and produced. It stores nothing: the caller saves the run.

1. The trigger comes first, then the steps in order.
2. If there is a condition, the engine reads its key path. `equals` and `contains` compare text exactly, so `Monday` and `monday` are different. `true` runs `then`, `false` runs `else`. An empty branch does nothing, and the run succeeds.
3. Before a node runs, each `{{ node.key }}` in its parameters is replaced by the value, as plain text, once. Nothing is evaluated.

| Case | What happens |
|---|---|
| a value is missing (the node that should have published it did not) | the node does **not** run, and its record says which values are missing. The run is `failed` and stops |
| the condition's value is missing | no branch runs. The run is `failed`, and `condition.error` says which value is missing |
| a node throws an error | the run is `failed` and stops, and the node's record has the error message |
| a node type is not registered anymore | the same: the node fails with a reason |

Nodes that already ran are not undone. A REAction that throws is first retried (see Retries below): the run only fails once every attempt has failed.

## Retries

When a REAction fails, it is tried again, with a longer wait each time. With the default policy:

| Attempt | Waits before it |
|---|---|
| 1 | nothing |
| 2 | 1 second |
| 3 | 2 seconds |

If the 3rd attempt fails too, the node fails with `failed after 3 attempts: <last error>`, and the run is `failed`. Each failed attempt is written in the server log. Actions are not retried: the hook scheduler asks them again 30 seconds later.

| Setting | Default | Allowed | Meaning |
|---|---|---|---|
| `RETRY_MAX_ATTEMPTS` | `3` | 1 to 10 | attempts in total, the first one included |
| `RETRY_FIRST_DELAY_IN_SECONDS` | `1` | 1 to 3600 | wait before the 2nd attempt. Each next wait is twice the one before, and never more than one hour |

Both are optional. A value outside the allowed range stops the server at start-up with a message naming it. The limits keep every wait under Node's timer limit (about 24.8 days), above which Node would silently wait 1 ms instead.

The retries live in `src/retries/` and wrap each REAction when the registry is built (`src/nodes/nodes.module.ts`). The engine does not know about them: removing the folder and that line removes the feature. Why this design, and its limits (a REAction may run twice if its answer is lost): [research 11](../docs/research/11-retries.md).

## Hooks

The hook scheduler in `src/hooks/` starts workflows with no client open. It starts with the server, and at every check (every 30 seconds by default):

1. it lists the enabled workflows of every user;
2. it asks each workflow's Action for its events (`execute` of the trigger);
3. for each event, it records `(workflow id, event id)` as handled. Only if that pair is new does it start the run, through the engine.

So an event starts **at most once**, even if the server stops in the middle of its run and starts again. Why this design, and its limits: [research 10](../docs/research/10-hook-events.md).

| Case | What happens |
|---|---|
| the same event at the next check | skipped |
| an Action fails, for example its service is down | a warning in the log, and the other workflows are still checked |
| an Action does not answer within its timeout (10 seconds by default) | it counts as failed for this check, and the other workflows are still checked |
| a workflow cannot be checked, for example the database fails while recording its event | an error in the log, and the other workflows are still checked. The server keeps running |
| the enabled workflows cannot be listed | an error in the log, and the next check tries again |
| a run is slow | the next checks do not wait for it |
| a workflow is disabled | its Action is not asked anymore |

| Setting | Default | Meaning |
|---|---|---|
| `HOOK_CHECK_INTERVAL_IN_SECONDS` | `30` | time between two checks. Shorter detects events sooner, but asks the services more often |
| `HOOK_ACTION_TIMEOUT_IN_SECONDS` | `10` | how long one Action may take to answer, before it counts as failed for that check |

Both are optional. A value that is not a whole number from 1 to 86400 (one day) stops the server at start-up with a message naming it. They are read in `src/hooks/hook-settings.ts`.

The Timer service has two Actions. Both publish `fired_at` (ISO date) and `weekday` (`Monday` to `Sunday`), in UTC.

| Action | Parameter | Fires |
|---|---|---|
| `timer.every_minutes` | `minutes`, from 1 to 1440 | once per period of that length, counted from midnight UTC |
| `timer.daily_at` | `time`, `HH:MM` in UTC | once a day, at the first check in the hour after that time |

`timer.every_minutes` also fires at the first check after the workflow is saved, because the current period has already started. "Every 60 minutes" saved at 10:59 fires at about 10:59, then at 11:00.

**Todoist token:** the server uses one `TODOIST_API_TOKEN` from the environment for all users. Every workflow that calls `todoist.create_task` or `todoist.close_task` acts on the same Todoist account. Use a dedicated test account for the demo, not a personal one.

**Kept in memory for now:** the handled events, until the database (#89). A real restart of the server empties them today; the `handled_events` table comes next, behind the same `HandledEventsRepository`.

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

`validateWorkflow(body, catalogue)` in `src/workflows/definition/` is a pure function: no NestJS and no database. It receives the raw JSON body and returns every problem with its path, for example `steps[1].params.message`. The catalogue comes from the node registry: for each node type, its `kind` (trigger or reaction), its parameters with `required`, and the keys it publishes. The condition is not a node type: it is the `condition` field of the workflow.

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
npm run coverage   # lines and branches covered by the tests
npm run build
```

Coverage on 27/11: 99 % of lines. The validator (`src/workflows/definition/`) is at 100 % of lines and branches. Most branches left are in decorators: TypeScript adds a hidden branch to each decorated property type. The others are code that only runs on a bug, such as `@Session()` used on a public route.

## Docker

```sh
docker build -t area-server .
docker run --rm -p 8080:8080 -e PORT=8080 -e WEB_CLIENT_ADDRESS=http://localhost:5173 area-server
```
