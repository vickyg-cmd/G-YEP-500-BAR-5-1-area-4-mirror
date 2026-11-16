# ADR 0002 — Back-end: TypeScript and NestJS

Issue #22. Date: 16/11/2026. Owner: AlecBeausoleil. Status: **accepted** on 16/11, follows [`decision/RECOMMENDATION.md`](../../decision/RECOMMENDATION.md).

The recommendation lists the server language and the server framework as two documents (0001 and 0002). The subject asks for three technology documents: front-end, back-end and persistence. So we keep three: [0001 front-end](0001-frontend.md), this one for the whole back-end (language and framework), and [0003 database](0003-database.md).

## Context

The application server does everything that is not presentation. It must:

- run **hooks** that detect Actions and start workflows with no client open, and run the workflow engine (linear chain, one condition, key-path substitution);
- serve an **OpenAPI description** of its HTTP API with a browsable page, covering every endpoint the clients call, errors included, and fail a test when the code and the description disagree;
- handle **local authentication, OIDC and OAuth2** to the services, and keep each user's delegated tokens;
- be built in **parallel** with two clients by four members, and be extended by adding Services, Actions and REActions without rewriting the engine (ENG-EXT);
- run in **Docker Compose**.

The subject strongly discourages full-stack frameworks, because one codebase blurs the boundary between clients and server. So the choice is a server framework only.

Features we selected depend on it: SEC-CRYPTO (tokens encrypted before saving), SEC-DEPS (the server's dependencies are scanned on every contribution), ENG-RETRY (a retried REAction must not run twice), SYS-HEALTH.

We tested three servers, one in each spike, with the same five tests: `/ping`, a database with bad input and a restart, a hook with no client open and an OpenAPI page. The three spikes ran on three different machines (Windows, Linux, macOS), so times and memory are indications, not exact comparisons.

## Options

| | NestJS, TypeScript (Stack A) | Spring Boot, Java 17 (Stack B) | FastAPI, Python 3.14 (Stack C) |
|---|---|---|---|
| Same language as the recommended clients (React, React Native: TypeScript) | **yes** | no | no |
| All 5 spike tests reached | yes | yes | yes |
| `PORT` missing | the generated code silently uses 3000; with our check, exit code 1 | refuses to start | exit code 1 with a clear message |
| `POST /ping` | `404` (NestJS sends no `405`) | `405` | `405` |
| Bad input | `400`, the message names the wrong property | `400`, but 4 of the 6 bad requests get the same generic message | `400`, every message names the wrong field |
| Server without its database | not tested | refuses to start | starts, `/ping` still says `ok`, routes that use the database give `500` |
| Hook | one timer per AREA, restarted for every saved AREA when the server starts | a task that reads the saved AREAs every second | a task that reads the saved AREAs every second |
| OpenAPI | `@nestjs/swagger`: **one `@ApiProperty` decorator per request field**; the plugin that adds them was not tested | `springdoc`: fields come from the code, no annotation | built in; it announced a `422` the server never sent, fixed by hand after a test caught it |
| Server tests in the spike | 15, against the real database | 15, against the real database, written after the timebox | 21, against a separate test database |
| Trivy, server | 0 | 4 in the MariaDB driver (3 MEDIUM, 1 LOW) | 0, but only after listing all 30 packages: `requirements.txt` had 3 |
| Server packages | 157 at run time, 323 in total | 83 libraries in the jar | 25 at run time |
| Memory while waiting | 118 MB | 448 MB | 69 MB |
| Start to first answer | 4.5 s | 3.1 to 3.3 s | 0.35 to 0.5 s |
| Team survey, before the spikes | NestJS shipped by two members | Spring Boot never used by any member | FastAPI tried by two members, shipped by none |

## Decision

**TypeScript with NestJS**, on its default Express engine.

1. **One language from the server to both clients.** The web client (React) and the mobile client (React Native) are TypeScript, so the types of our API requests and answers can be shared, and every member can review every part. With Java or Python, the server would be a second language beside the clients.
2. **The team already knows it.** NestJS was shipped by two members before the spikes. Nobody had used Spring Boot, and nobody had shipped FastAPI. For a project of four people and a fixed date, that matters more than a lower memory figure.
3. **The spike gave what the server needs.** Errors name the wrong property, saved AREAs are reloaded and their timers restarted after a restart, the OpenAPI page works, and 15 tests ran against the real database. Its Trivy scan found nothing in the server.
4. **It is only a server framework.** Its modules and injectable classes should suit ENG-EXT, with one registry of node types that the discovery endpoint also reads. This is an expectation, not something the spike tested: we check it in M04.

We do not take **Spring Boot** for this project. It is mature, springdoc describes fields without any annotation, and its tests were easy to write. But it would be a second language, its memory was almost four times that of NestJS (448 MB against 118 MB, on different machines), the server does not start without its database, and nobody on the team has used it.

We do not take **FastAPI** for this project. It was the lightest and fastest to start (69 MB, about half a second to start), with clear errors and built-in OpenAPI. But it would also be a second language, nobody has shipped it, and its dependencies are not locked by default, so a scan sees only 3 of 30 packages until the full list is given.

## Consequences

What we must do, from the spike limits:

- **A contract test between the code and the OpenAPI description** (M26). Every request field needs its own decorator to appear in the description, so a forgotten decorator would hide a field from the clients. We also try the plugin that adds them automatically.
- **A separate test database** (M05). In the Stack A spike, the tests used the app's database and their AREAs appeared in the web page.
- **Keep the spike's server settings:** `PORT` with no default, `X-Powered-By` turned off, and CORS limited to our web client, read from `WEB_CLIENT_ADDRESS`.
- **Scan the runtime dependencies on every contribution** (SEC-DEPS, M24), with a threshold on what runs in the server. The server brought 157 runtime packages, so most of the work is keeping them updated.
- **Clients must not rely on `405`.** NestJS answers `404` to a wrong method.
- **A real health check** (SYS-HEALTH). Stack C showed that `/ping` can say `ok` while the database is down.

What this decision does not settle:

- **How a hook knows which events it already handled** (kamal999A's architecture question), and how the hook runs: in the spike it lives inside the server process, like in the other two stacks. A long hook run could slow the API, and ENG-ASYNC is not in our selection.
- **The OAuth2 and OIDC libraries.** The spike did not test them. Passport is the one NestJS documents, and we choose in M06 and M08.
- **How tokens are encrypted** (FranciscooGarciaa's architecture question), answered in M13.

If we had taken another option: with **Spring Boot**, the server would be Java and the clients TypeScript, so API types would be written twice and checked only by tests. With **FastAPI**, the same, in Python, with a lock file to add before any scan means anything.

Cost we accept: **a wide supply chain, and a decorator on every field.** The NestJS server brought 157 runtime packages (323 with development tools), against 25 for FastAPI, so more libraries to scan, update and trust. And every request field needs an `@ApiProperty`, which a contract test must watch.
