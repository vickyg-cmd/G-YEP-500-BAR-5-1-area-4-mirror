# Spike: Stack A — React, React Native, NestJS, PostgreSQL

Date: 14 November 2026. Tested by kamal999A, following [`../PROTOCOL.md`](../PROTOCOL.md).

| Part | Technology | Version (`npm ls`, `postgres --version`) |
|---|---|---|
| Server | NestJS on Express | `@nestjs/core` 12.5.0, TypeScript 6.0.3 |
| Data | PostgreSQL in Docker, through TypeORM | PostgreSQL 17.12, `typeorm` 1.1.3 |
| Web | React, built with Vite | React 19.3, Vite 8.3.8 |
| Mobile | React Native with Expo | Expo SDK 58, React Native 0.88.1 |

## Timebox

60 minutes for the whole stack, from 14:44 to 15:44, tests in order. I stopped at **15:15, after 31 minutes**, with all five tests reached. Test 5 was compiled but not run on a phone.

| Test | Time | Result |
|---|---|---|
| 1. `/ping` on 8080 | 14:44–14:54 | ✅ |
| 2. Database, bad input, restart | 14:56–15:04 | ✅ |
| 3. Hook and OpenAPI | 15:04–15:06 | ✅ |
| 4. Web page | 15:06–15:09 | ✅ checked in my browser |
| 5. Mobile app | 15:09–15:15 | ⚠️ type check and iPhone bundle build pass, **not run on a device** |

The two minutes between tests 1 and 2 were Docker Desktop starting.

## What consumed the most minutes

Test 1 took 10 of the 31 minutes, a third of the run, for the smallest target. The time went into three things:

- **comparing before choosing**: creating the project with the official generator (90 s) and by hand (19 s), then running the same `/ping` on Express and on Fastify;
- **installs**: the generator alone installed 337 packages;
- **a false result**: my first curl on port 8080 was answered by an older server still running, so I had to find the port's owner and run again.

The next largest was test 5 (6 minutes): installing Expo took 88 s for 453 packages, before writing a single line of the app. Tests 3 and 4 took 2 and 3 minutes, because the server and the official NestJS packages were already in place.

## Test 1 — `/ping` on port 8080

```
$ curl -i http://localhost:8080/ping
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
Content-Length: 15
ETag: W/"f-VaSQ4oDUiZblZNAEkkN+sX+q3Sg"

{"status":"ok"}
```

| Choice | Options tried | Observed | Picked |
|---|---|---|---|
| Creating the project | official generator `nest new` / manual install | generator: 90 s, 337 packages, 166 MB. Manual: 19 s, 100 packages, 51 MB. Both have the same 5 runtime packages, the difference is tests, linter, formatter and the CLI | generator, our rules ask for tests, linter and formatter anyway |
| Engine under NestJS | Express / Fastify | both answer exactly 15 bytes with the JSON label. Fastify adds 47 packages. Express sends `X-Powered-By: Express` | Express, with `X-Powered-By` turned off |
| `PORT` missing | generated code / stop with an error | the generated `main.ts` uses `process.env.PORT ?? 3000`, so the server starts silently on 3000. With my check it prints `PORT environment variable is not set` and exits with code 1 | stop with an error |

`POST /ping` answers `404`. NestJS does not send `405 Method Not Allowed`.

On my first curl, port 8080 was still held by an older server of mine, which gave the same answer. I checked the owner of the port with `Get-NetTCPConnection -LocalPort 8080 -State Listen` before trusting a result after that, and added this check to the protocol.

## Test 2 — PostgreSQL, bad input, restart

PostgreSQL runs from `compose.yaml` with `docker compose up -d database`. The password comes from `.env`, which is not committed, and `.env.example` lists every setting.

| Choice | Options tried | Observed | Picked |
|---|---|---|---|
| Talking to PostgreSQL | `pg` / TypeORM / Prisma | install alone: `pg` 4 s, 17 packages, 3.8 MB. TypeORM 18 s, 61 packages, 45 MB. Prisma 27 s, 138 packages, 312 MB, plus a generate step | TypeORM, the integration NestJS documents. `pg` is lighter but needs all SQL written by hand |

```
$ Invoke-RestMethod -Method Post http://localhost:8081/areas -Body '{"everySeconds":2,"message":"drink water"}'
{"id":3,"everySeconds":2,"message":"drink water"}
(server stopped and started again)
$ curl http://localhost:8081/areas
[{"id":1,...},{"id":2,...},{"id":3,"everySeconds":2,"message":"drink water"}]
```

Bad input gets a `400` with a precise message:

```
{"message":["property everySecond should not exist","everySeconds must not be less than 1","everySeconds must be an integer number"],"error":"Bad Request","statusCode":400}
```

From PowerShell, `curl.exe -d '{...}'` cut the body at the space in "drink water". The server answered `400 Unterminated string in JSON`, so a broken body is refused, not saved.

## Test 3 — hook and OpenAPI

Each AREA gets a timer when it is created. When the server starts, it reloads every saved AREA and restarts its timer. Timers are registered with `@nestjs/schedule`, which stops them when the server stops.

```
created: {"id":7,"everySeconds":2,"message":"stretch your legs"}
(no client open, waiting 5 seconds)
[Nest] 32992  - 3:06:08 PM     LOG [TimerHooks] area 7 fired: stretch your legs
[Nest] 32992  - 3:06:10 PM     LOG [TimerHooks] area 7 fired: stretch your legs
```

`@nestjs/swagger` serves the browsable page at `/docs` (HTTP 200) and the description at `/docs-json`, which lists `/ping` and `/areas`. Each request field needs an `@ApiProperty` decorator to appear in it. I did not test the NestJS plugin that adds them automatically.

## Test 4 — web page

The page shows the server status and the saved AREAs. Seen in my browser at `http://localhost:5173`:

```
AREA
Server: ok
Saved AREAs
Every 5 s: drink water
Every 2 s: stretch your legs
...
```

| Choice | Options | Reason | Picked |
|---|---|---|---|
| Creating the React app | Next.js / Vite | not tested: the subject says full-stack frameworks are strongly discouraged, and Next.js is one | Vite |
| Letting the page call the server | allow every website / allow only our web client | `curl -D - -H "Origin: ..."`: the server sends `Access-Control-Allow-Origin: http://localhost:5173` whatever the origin, so a browser on any other site blocks the answer | only our web client, read from `WEB_CLIENT_ADDRESS` |

## Test 5 — mobile app

A screen where the user types the server address and checks its status. `npx tsc --noEmit` passes, and `npx expo export --platform ios` builds the iPhone bundle (598 modules, 1.5 MB, 18 s). I did not run it on a device within the timebox, so I cannot say it works on a phone yet.

## Automated tests

15 tests with Vitest and Supertest, all passing, against the real database (`npx vitest run`, in `server/`):

- `/ping`: exact body and JSON label, `X-Powered-By` hidden, `POST` refused, unknown route `404`
- `PORT` read from the environment, error when missing
- `/areas`: saved with an id, 5 bad inputs refused with `400`, still there after a restart
- hook fires with no client connected, OpenAPI description lists every route

Lint (`oxlint`), formatting (`prettier --check`) and both builds pass.

## Security scan

`docker run --rm -v "${PWD}:/src" aquasec/trivy fs --scanners vuln /src`, Trivy 0.76.2:

| Part | Vulnerabilities |
|---|---|
| server | 0 |
| web | 0 |
| mobile | 1 MEDIUM: `minimatch` 10.2.6, CVE-2026-118764, denial of service through a crafted glob pattern, fixed in 11.0.1. It comes with the Expo tooling |

## Measurements

Taken on my machine (Windows 11) after the timebox, three runs each, middle value kept. A first series was taken while the Trivy scan was running and gave slower numbers (web build 39 s), so I discarded it.

| What | Result | Command |
|---|---|---|
| Server build | 6.1 s | `Measure-Command { npm run build }` in `server/` |
| Web build | 1.4 s | same in `web/` |
| Server: start to first answer | 4.5 s | stopwatch from `node dist/main.js` to the first `curl /ping` that succeeds |
| Server memory while waiting | 118 MB | `(Get-Process -Id <pid>).WorkingSet64` |
| Packages, server | 157 runtime, 323 in total | `npm ls --omit=dev --all --parseable`, `npm ls --all --parseable` |
| Packages, web | 3 runtime, 28 in total | same |
| Packages, mobile | 453 in total, 352 MB | same, `du -sh node_modules` |
| Lines I wrote | server 182 + 140 tests, web 73, mobile 66 | line count of `src/`, `test/` and `App.tsx` |

## Limits I know about

- The tests use the same database as the app, so test AREAs ("tick", "restart check") appear in the web page. The real project needs a separate test database.
- AREAs cannot be deleted, and their timers run until the server stops.
- `synchronize: true` builds the tables from the code at start-up. That is fine for a spike, but a real project uses migrations.
- The mobile app was not run on a phone.

## What I would need to go further

- Run the mobile app on a phone with Expo Go, on the same Wi-Fi as the server.
- A separate test database, and migrations instead of `synchronize`.
- Try OAuth2 and OIDC login with Passport, the library NestJS documents for it.

## How to run it

```
cd spikes/stack-a
copy .env.example .env          # then set your own password
docker compose up -d database
cd server; npm install; npm run build; npm run start:prod
cd ../web; npm install; npm run dev       # http://localhost:5173
cd ../mobile; npm install; npx expo start # scan the QR code with Expo Go
```
