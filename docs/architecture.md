# Architecture

Issue #77. Date: 30/11/2026. Owner: kamal999A. Version 1, for the MVP (01/12). It describes what runs where, how a workflow runs and fails, and what we store. Each decision links to the record that explains it.

Status words used below: **on main** is merged; **in review** has an open pull request; **planned** is not written yet.

## The parts

```mermaid
flowchart LR
  web["Web client<br/>React + Vite"] -- "HTTP, JSON<br/>Bearer token" --> server
  mobile["Android client<br/>React Native + Expo"] -- "HTTP, JSON<br/>Bearer token" --> server
  subgraph server ["Application server (NestJS)"]
    api["HTTP API<br/>+ OpenAPI at /docs"]
    hooks["Hook scheduler<br/>every 30 s by default"]
    engine["Workflow engine"]
    registry["Node registry<br/>Services, Actions, REActions"]
    api --> engine
    hooks --> engine
    api --> registry
    hooks --> registry
    engine --> registry
  end
  server --> db[("PostgreSQL")]
  registry -- "Actions and REActions" --> services["Third-party services<br/>GitHub, Todoist, Dropbox, Notion"]
```

| Part | Technology | Folder | Role | Status |
|---|---|---|---|---|
| Application server | NestJS, TypeScript ([ADR 0002](adr/0002-backend.md)) | `server/` | every business rule: accounts, workflows, hooks, engine | on main |
| Web client | React, Vite, React Router ([ADR 0001](adr/0001-frontend.md), [research 08](research/08-web-routing-and-translations.md)) | `web/` | accounts, the builder, the list of workflows and their runs | login (#99), register (#100), list (#102) and builder (#103) on main |
| Android client | React Native with Expo ([ADR 0001](adr/0001-frontend.md)) | `mobile/` | the server address, login, the list of workflows with their state. No builder, and no way to enable or disable a workflow yet | on main (#96) |
| Database | PostgreSQL through TypeORM ([ADR 0003](adr/0003-database.md)) | `server/src/database/` | everything the server keeps | connection and migrations on main (#89); users, sessions and workflows stored in it on main (#112) |
| Docker Compose | — | `compose.yaml` | starts the database, the server and the web client with one command | on main (#95) |

The clients hold no rule of their own: they show what the server answers, and the server checks everything again. The subject asks for this split, and it lets the two clients and the server be built in parallel by different members.

## How the parts talk

| From → to | How | Where it is described |
|---|---|---|
| clients → server | JSON over HTTP. A protected route needs `Authorization: Bearer <token>`, from `POST /auth/login` | the OpenAPI description at `/docs` and `/docs/openapi.json`, checked against the code by `server/test/openapi.spec.ts` |
| web client → server | only from the address in `WEB_CLIENT_ADDRESS` (CORS) | `server/src/create-application.ts` |
| clients → catalogue | `GET /about.json`, public: every Service, Action and REAction with its parameters and published keys, so the clients hard-code no list | `server/README.md`, "Services, Actions and REActions" |
| server → third-party services | each node type calls its service inside its own `execute()`, nothing else in the server knows the service | `server/src/nodes/` |

Every error has one shape, `{ statusCode, error, message, errors? }`. A `400` lists each problem with the path of its field, so a form shows it next to that field ([research 05](research/05-api-errors.md)).

## Inside the server

One NestJS module per subject, under `server/src/`. A module that stores something only knows a repository **interface**: an in-memory version, and a PostgreSQL version for users, sessions and workflows (#112), chosen at start-up with no change in the module: PostgreSQL when `DB_HOST` is set, memory otherwise.

| Module | Role | Status |
|---|---|---|
| `auth/`, `users/` | register, login, logout, the session guard that protects every route by default ([ADR 0005](adr/0005-authentication.md)) | on main |
| `workflows/` | the workflow API, and the check of a workflow when it is saved (`definition/validate-workflow.ts`, [ADR 0004](adr/0004-workflow-model.md)) | on main |
| `nodes/` | the node interface, the registry built at start-up, and one file per service in `nodes/services/` (ENG-EXT) | on main |
| `about/` | `GET /about.json`, built from the registry only | on main |
| `engine/` | runs one workflow once its Action fired | on main |
| `runs/` | the run records of a workflow: a `running` record when the run starts, then the finished one, which is never changed | on main (#104), kept in memory |
| `hooks/` | the scheduler that detects Actions with no client open, with a timeout on each Action ([research 10](research/10-hook-events.md)). The check interval and the Action timeout are settings, `HOOK_CHECK_INTERVAL_IN_SECONDS` and `HOOK_ACTION_TIMEOUT_IN_SECONDS` | on main (#98, #109) |
| `retries/` | retries a REAction that fails, with growing delays. It wraps each REAction where the registry is built, so the engine does not know it ([research 11](research/11-retries.md)) | on main (#107) |
| `health/` | `GET /health`, reports server status | on main (#97) |
| `openapi/`, `errors/`, `environment/`, `ping/` | the API description, the error shape, settings read from the environment, `/ping` | on main |

A node type, an Action or a REAction, follows one interface (`server/src/nodes/node-type.ts`): its parameters, `validateParameters()` when a workflow is saved, `execute()` when it runs, and the keys it publishes. The engine, the validator and `about.json` only know this interface, so a new node type changes no other file than its service file and, for a new service, one line in `registered-services.ts`.

## How a workflow runs

### The model

A workflow is one Action, a chain of REActions, then at most one condition whose two branches end the workflow ([ADR 0004](adr/0004-workflow-model.md)):

```json
{ "trigger":   { "id": "trigger", "type": "timer.daily_at", "params": { "time": "08:00" } },
  "steps":     [ { "id": "reaction_1", "type": "todoist.create_task", "params": { "content": "Plan {{ trigger.weekday }}" } } ],
  "condition": { "left": "trigger.weekday", "operator": "equals", "right": "Monday",
                 "then": [ "…REActions…" ], "else": [ "…REActions…" ] } }
```

Everything is checked when the workflow is saved: its shape, the node types, the parameters, and that every `{{ node.key }}` points to a key published by a node that runs earlier on the same path. The web builder produces this JSON ([ADR 0006](adr/0006-workflow-builder.md)).

### From an event to a run

```mermaid
sequenceDiagram
  participant S as Hook scheduler
  participant A as Action (execute)
  participant H as Handled events
  participant E as Engine
  participant R as REActions
  loop every check (30 seconds by default), for each enabled workflow
    S->>A: which events now?
    A-->>S: events, each with an id
    S->>H: recordIfNew(workflow, event id)
    alt the pair is new
      H-->>S: new
      S->>E: run(workflow, event values)
      E->>R: each REAction in order, then one branch
    else already handled
      H-->>S: skipped
    end
  end
```

1. The scheduler asks each enabled workflow's Action for its events. The Action gives each event an id that stays the same for the same event: for the Timer, the time it should fire.
2. The pair (workflow, event id) is recorded **before** the run starts. If the pair was already there, the event is skipped. So an event starts **at most once** ([research 10](research/10-hook-events.md)). Today the handled events are kept in memory, so this holds only while the server keeps running: after a restart, an event can start again. Once they are stored in the database, it also holds across a restart.
3. The engine runs the REActions in order. Before each one, it replaces every `{{ node.key }}` by its value, as plain text, once: nothing is evaluated. Then it evaluates the condition and runs one branch.
4. The scheduler does not wait for the run to finish, so a slow service cannot hold back the other workflows.

### When something fails

| Case | What happens | Status |
|---|---|---|
| an Action fails (its service is down) | a warning in the server log; the other workflows are still checked; the Action is asked again at the next check | on main (#98) |
| an Action never answers | it is stopped after 10 seconds by default (`HOOK_ACTION_TIMEOUT_IN_SECONDS`) and handled as a failure, so the other workflows are not held | on main (#98, #109) |
| a REAction throws an error | it is tried again, 3 attempts in total by default, waiting 1 s then 2 s ([research 11](research/11-retries.md)). If every attempt fails, the run stops there and is `failed`, and the node's record says `failed after 3 attempts: <last error>`. Nodes that already ran are not undone | on main (#107) |
| a value is missing for a `{{ node.key }}` | the node does not run, its record names the missing value, and the run is `failed` | on main |
| the condition's value is missing | no branch runs, and the run is `failed` | on main |
| a node type is no longer registered | the node fails with a reason | on main |
| the server stops in the middle of a run | today, handled events and runs are kept in memory, so a restart forgets both: the event can start again, and the unfinished run is lost. Once both are in the database, the event is not started again and the run keeps its `running` record | in memory on main (#98, #104); database planned |

## What we store

The database connection and the migration tooling are on main (#89). Since #112, users, sessions and workflows are stored in PostgreSQL when `DB_HOST` is set, which Docker Compose does (#95), so they survive a restart. Runs and handled events stay in memory for the MVP: they are lost when the server stops. The tables below are the full PostgreSQL schema, from the research and the pull requests. Every table owned by a user is linked to it with `ON DELETE CASCADE`, so deleting an account deletes everything it owns (SEC-GDPR).

| Table | Holds | Important columns and rules | Decided in | Status |
|---|---|---|---|---|
| `users` | accounts | `email` unique, in lower case; `password_hash` (argon2id) | [research 01](research/01-password-hashing.md) | on main (#89, #112) |
| `sessions` | login sessions | `token_hash` (SHA-256 of the token: the token itself is never stored), `user_id`, `expires_at` | [research 02](research/02-session-token.md) | on main (#112) |
| `workflows` | workflows | `user_id`, `name`, `enabled` | [research 03](research/03-workflow-storage.md) | on main (#112) |
| `workflow_nodes` | one row per node | `kind` (trigger, reaction, condition), `branch` (main, then, else), `position`, `type`, `params`. The database itself refuses a second trigger, a nested condition, or two nodes at the same place | [research 03](research/03-workflow-storage.md) | on main (#112) |
| `runs` | what each run did | the workflow, start and end, outcome, each node's inputs, outputs and error. A finished run is never changed | issue #67 | planned; the records are on main in memory (#104) |
| `handled_events` | events already handled by a hook | primary key `(workflow_id, occurrence_id)`, inserted with `ON CONFLICT DO NOTHING`, so two checks at the same moment cannot both start an event | [research 10](research/10-hook-events.md) | planned; on main in memory (#98) |

The server connects with a limited database user, not the administrator, and the schema changes only through migrations ([ADR 0003](adr/0003-database.md)).

## Decisions

| Record | Decision |
|---|---|
| [ADR 0001](adr/0001-frontend.md) | React for the web, React Native with Expo for Android |
| [ADR 0002](adr/0002-backend.md) | NestJS and TypeScript for the server |
| [ADR 0003](adr/0003-database.md) | PostgreSQL |
| [ADR 0004](adr/0004-workflow-model.md) | the workflow model, its check at save time, one row per node |
| [ADR 0005](adr/0005-authentication.md) | argon2id passwords of at least 15 characters, opaque session tokens |
| [ADR 0006](adr/0006-workflow-builder.md) | the builder is one form with the steps as a list |
| [research 10](research/10-hook-events.md) | hooks record each event by its id before running it |
| [research 11](research/11-retries.md) | a wrapper retries each REAction, each wait twice the one before |

The research notes in [`research/`](research/) hold the experiments behind these decisions, each with the command that reproduces it.

## Known gaps at the MVP

| Gap | Effect | Next step |
|---|---|---|
| runs and handled events are kept in memory | a restart of the server loses the run history, and an event can start again | tables for runs and handled events after the MVP |
| the REAction timeout is in each service, not in one place | the Todoist REActions stop after 10 s (#105), and the retry wrapper counts that as a failed attempt. A new service that forgets its own timeout would hold its run indefinitely, and the 10 s is not a setting like the Action timeout | one timeout for each attempt, in the retry wrapper, after the MVP |
| every REAction error is retried | a refused request, such as a Todoist 400 for a wrong task id, gets 3 attempts that cannot succeed. It costs about 3 s and two useless calls, and the run still ends `failed` with the right reason | a service marks an error as final (4xx except 408 and 429), and the retry wrapper stops at once ([research 11](research/11-retries.md)), with ENG-RETRY in the Final |
| a retried REAction may act twice | if a service did the work but its answer was lost, the next attempt does it again | the second part of ENG-RETRY in the Final ([research 11](research/11-retries.md)) |
| the services have no OAuth2 subscription yet | the MVP uses one personal token from the environment for its service (#66) | OAuth2 subscriptions in the Final |
| CI does not run | every GitHub Actions job is refused by the organisation's billing, so reviewers run lint, tests and build by hand | to fix with the Epitech staff |
| the Timer works in UTC | a user in Paris writes `07:00` to get 08:00 in winter | a time zone parameter if users ask |
