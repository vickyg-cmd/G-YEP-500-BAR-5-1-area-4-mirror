# AREA

AREA is an automation platform, in the style of IFTTT or Zapier. A user builds a **workflow**: when an **Action** happens in a service, the server runs one or more **REActions**, with an optional **condition** that chooses between two branches. A REAction can reuse what an earlier step produced, such as `{{ trigger.weekday }}`.

It has an application server, a web client and an Android client. The server does all the work: the two clients only show what it answers.

| Folder | What | Technology |
|---|---|---|
| [`server/`](server/README.md) | accounts, workflows, hooks, engine, API | NestJS, TypeScript, PostgreSQL |
| [`web/`](web/README.md) | web client: accounts, workflow builder, workflows and their runs | React, Vite |
| `mobile/` | Android client: server address, login, list of workflows | React Native, Expo |
| [`docs/`](docs/README.md) | architecture, decisions, research, plan, stack spikes | |
| `scripts/` | secret scan | |

## Run it

You need Docker with Docker Compose.

From the root of the repository:

```sh
cp .env.example .env
```

In `.env`, replace the two `change_me` passwords (`DB_PASSWORD` and `DB_MIGRATION_PASSWORD`). To use the Todoist REActions, also set `TODOIST_API_TOKEN` to a personal token of a Todoist account. Never commit `.env`.

```sh
docker compose up --build   # database, database tables, server and web client
```

The tables are created or updated by themselves: a `migrate` service runs before the server and then stops. If another PostgreSQL already uses port 5432 on your computer, stop it first.

| Address | What |
|---|---|
| http://localhost:5173 | web client |
| http://localhost:8080/ping | the server answers `{"status":"ok"}` |
| http://localhost:8080/health | state of the server and its database |
| http://localhost:8080/about.json | the Services, Actions and REActions of this server |
| http://localhost:8080/docs | the API description (OpenAPI), also as JSON at `/docs/openapi.json` |
| http://localhost:8080/metrics | run count, failure rate and average duration, in the Prometheus format |
| http://localhost:3000 | Grafana dashboard of the runs, read-only, only from this computer |

If port 8080 is already used, change `PORT` in `.env`, **and** the port in `VITE_SERVER_ADDRESS`, then run `docker compose up --build` again.

`docker compose down` stops everything. `docker compose down -v` also deletes the database.

### Mobile client

```sh
cd mobile
npm install
npm start
```

Open the app with Expo Go on a phone on the same network. In its settings, the server address is the address of your computer on that network, such as `http://192.168.1.20:8080`, not `localhost`.

## Try it

1. Open the web client and create an account. A password has at least 15 characters.
2. Create a workflow: choose a Timer Action, add Todoist REActions, and a condition if you want one.
3. It starts enabled. The server checks the Actions every 30 seconds by default (`HOOK_CHECK_INTERVAL_IN_SECONDS`), even when no client is open.
4. Open the workflow to see its runs, and what each step received and produced.

The times of the Timer are in UTC.

## Check the code

In `server/` and in `web/`:

```sh
npm install
npm run lint
npm test
npm run build
```

In `mobile/`: `npm install`, then `npx tsc --noEmit`. From the root, `./scripts/secret-scan.sh` looks for secrets in the Git history.

GitHub Actions runs these checks on `main` after each merge. The checks run on a [mirror repository](https://github.com/vickyg-cmd/G-YEP-500-BAR-5-1-area-4-mirror) (`vickyg-cmd/G-YEP-500-BAR-5-1-area-4-mirror`) because the main organisation's Actions billing is inactive. Any `git push origin` goes to both repositories at once — `origin` is configured with two push URLs. For pull requests, run the checks locally before merging.

## Documentation

| Document | What |
|---|---|
| [Architecture](docs/architecture.md) | the parts, how a workflow runs and fails, what we store, **the known limits** |
| [Decisions (ADRs)](docs/adr/) | why we chose each technology and design |
| [Research](docs/research/) | the experiments behind the decisions |
| [Secrets](docs/secrets.md) | the rules, the secret scan and the log check |
| [Plan](docs/planning/project-wbs.md) and [MVP plan update](docs/planning/mvp-plan-update.md) | what we planned, what happened and what changed |
| [Feature selection](docs/planning/feature-selection.md) | the additional features we chose |
| [Method and tools](docs/planning/method-and-tools.md) | how we work as a team |

## Team

| Member | GitHub | Role |
|---|---|---|
| Alec Beausoleil | AlecBeausoleil | Project Manager and Full Stack |
| Francisco García Roca | FranciscooGarciaa | Full Stack |
| Kamal Huseynov | kamal999A | Full Stack |
| Victoria Gonzalez Malave | vickyg-cmd | Full Stack |
