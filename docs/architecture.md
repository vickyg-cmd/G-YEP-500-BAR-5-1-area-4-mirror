# Architecture

Issue #77. Date: 29/11/2026. Owner: kamal999A. Version 1, for the MVP (01/12). It describes what runs where, how a workflow runs and fails, and what we store. Each decision links to the record that explains it.

Status words used below: **on main** is merged; **in review** has an open pull request; **planned** is not written yet.

## The parts

```mermaid
flowchart LR
  web["Web client<br/>React + Vite"] -- "HTTP, JSON<br/>Bearer token" --> server
  mobile["Android client<br/>React Native + Expo"] -- "HTTP, JSON<br/>Bearer token" --> server
  subgraph server ["Application server (NestJS)"]
    api["HTTP API<br/>+ OpenAPI at /docs"]
    hooks["Hook scheduler<br/>every 30 s"]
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
| Web client | React, Vite, React Router ([ADR 0001](adr/0001-frontend.md), [research 08](research/08-web-routing-and-translations.md)) | `web/` | accounts, the builder, the list of workflows and their runs | login (#99), register (#100) and list (#102) on main; builder (#103) in review |
| Android client | React Native with Expo ([ADR 0001](adr/0001-frontend.md)) | `mobile/` | the server address, login, the list of workflows, enable and disable. No builder | in review (#96) |
| Database | PostgreSQL through TypeORM ([ADR 0003](adr/0003-database.md)) | `server/src/database/` | everything the server keeps | on main (#89) |
| Docker Compose | — | `compose.yaml` | starts the database and the server with one command | in review (#95) |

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

One NestJS module per subject, under `server/src/`. A module that stores something only knows a repository **interface**: an in-memory version today, a PostgreSQL version once the database is merged, with no change in the module.

| Module | Role | Status |
|---|---|---|
| `auth/`, `users/` | register, login, logout, the session guard that protects every route by default ([ADR 0005](adr/0005-authentication.md)) | on main |
| `workflows/` | the workflow API, and the check of a workflow when it is saved (`definition/validate-workflow.ts`, [ADR 0004](adr/0004-workflow-model.md)) | on main |
| `nodes/` | the node interface, the registry built at start-up, and one file per service in `nodes/services/` (ENG-EXT) | on main |
| `about/` | `GET /about.json`, built from the registry only | on main |
| `engine/` | runs one workflow once its Action fired | on main |
| `runs/` | the run records of a workflow | on main (#104) |
| `hooks/` | the scheduler that detects Actions with no client open ([research 10](research/10-hook-events.md)) | on main (#98) |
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

Everything is checked when the workflow is saved: its shape, the node types, the parameters, and that every `{{ node.key }}` points to a key published by a node that runs earlier on the same path. The web builder produces this JSON ([ADR 0006](adr/0006-workflow-builder.md), in review).

### From an event to a run

```mermaid
sequenceDiagram
  participant S as Hook scheduler
  participant A as Action (execute)
  participant H as Handled events
  participant E as Engine
  participant R as REActions
  loop every 30 seconds, for each enabled workflow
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
2. The pair (workflow, event id) is recorded **before** the run starts. If the pair was already there, the event is skipped. So an event starts **at most once**, also when the server stops in the middle of its run ([research 10](research/10-hook-events.md)).
3. The engine runs the REActions in order. Before each one, it replaces every `{{ node.key }}` by its value, as plain text, once: nothing is evaluated. Then it evaluates the condition and runs one branch.
4. The scheduler does not wait for the run to finish, so a slow service cannot hold back the other workflows.

### When something fails

| Case | What happens | Status |
|---|---|---|
| an Action fails (its service is down) | a warning in the server log; the other workflows are still checked; the Action is asked again at the next check | on main (#98) |
| a REAction throws an error | the run stops there and is `failed`; the node's record holds the error message. Nodes that already ran are not undone | on main |
| a value is missing for a `{{ node.key }}` | the node does not run, its record names the missing value, and the run is `failed` | on main |
| the condition's value is missing | no branch runs, and the run is `failed` | on main |
| a node type is no longer registered | the node fails with a reason | on main |
| the server stops in the middle of a run | the event is not started again; the run stays unfinished | on main (#98) |
| a transient error of a service | **not retried yet**: retries with growing delays come with #69 (ENG-RETRY) | in review (#107) |

## What we store

Sessions and workflows are still **in memory**, behind their repository interface: they are lost when the server stops. Users and run records are already in PostgreSQL (#89, #104). The tables below are the full PostgreSQL schema, from the research and the merged pull requests. Every table owned by a user is linked to it with `ON DELETE CASCADE`, so deleting an account deletes everything it owns (SEC-GDPR).

| Table | Holds | Important columns and rules | Decided in | Status |
|---|---|---|---|---|
| `users` | accounts | `email` unique, in lower case; `password_hash` (argon2id) | [research 01](research/01-password-hashing.md) | on main (#89) |
| `sessions` | login sessions | `token_hash` (SHA-256 of the token: the token itself is never stored), `user_id`, `expires_at` | [research 02](research/02-session-token.md) | planned |
| `workflows` | workflows | `user_id`, `name`, `enabled` | [research 03](research/03-workflow-storage.md) | planned |
| `workflow_nodes` | one row per node | `kind` (trigger, reaction, condition), `branch` (main, then, else), `position`, `type`, `params`. The database itself refuses a second trigger, a nested condition, or two nodes at the same place | [research 03](research/03-workflow-storage.md) | planned |
| `runs` | what each run did | the workflow, start and end, outcome, each node's inputs, outputs and error. A finished run is never changed | issue #67 | on main (#104) |
| `handled_events` | events already handled by a hook | primary key `(workflow_id, occurrence_id)`, inserted with `ON CONFLICT DO NOTHING`, so two checks at the same moment cannot both start an event | [research 10](research/10-hook-events.md) | on main (#98) |

The server connects with a limited database user, not the administrator, and the schema changes only through migrations ([ADR 0003](adr/0003-database.md)).

## Decisions

| Record | Decision |
|---|---|
| [ADR 0001](adr/0001-frontend.md) | React for the web, React Native with Expo for Android |
| [ADR 0002](adr/0002-backend.md) | NestJS and TypeScript for the server |
| [ADR 0003](adr/0003-database.md) | PostgreSQL |
| [ADR 0004](adr/0004-workflow-model.md) | the workflow model, its check at save time, one row per node |
| [ADR 0005](adr/0005-authentication.md) | argon2id passwords of at least 15 characters, opaque session tokens |
| [ADR 0006](adr/0006-workflow-builder.md) | the builder is one form with the steps as a list (in review) |
| [research 10](research/10-hook-events.md) | hooks record each event by its id before running it (in review) |

The research notes in [`research/`](research/) hold the experiments behind these decisions, each with the command that reproduces it.

## Known gaps at the MVP

| Gap | Effect | Next step |
|---|---|---|
| sessions and workflows are kept in memory | a restart of the server loses sessions and workflows | PostgreSQL repositories in progress (#89 merged) |
| Actions have a 10 s timeout, REActions have none | a REAction that never answers holds its run indefinitely | a timeout for REActions, after the MVP |
| no retry on a transient error | a transient failure of a service fails the run permanently | retries with growing delays in review (#107) |
| the services have no OAuth2 subscription yet | the MVP uses one personal token from the environment for its service (#66) | OAuth2 subscriptions in the Final |
| CI does not run | every GitHub Actions job is refused by the organisation's billing, so reviewers run lint, tests and build by hand | to fix with the Epitech staff |
| the Timer works in UTC | a user in Paris writes `07:00` to get 08:00 in winter | a time zone parameter if users ask |
