# Spike: Stack C — Vue, Kotlin, FastAPI, MongoDB

Date: 14–15 November 2026. Tested by Fran, following [`../PROTOCOL.md`](../PROTOCOL.md).

| Part | Technology | Version |
|---|---|---|
| Server | FastAPI on Uvicorn, Python 3.14 | `fastapi` 0.163.0, `uvicorn` 0.54.0, `pydantic` 2.14.3, Python 3.14.7 |
| Data | MongoDB in Docker, through the official async driver | MongoDB 8.0 (`mongo:8.0`), `pymongo` 4.20.0 (`AsyncMongoClient`) |
| API description | built into FastAPI | OpenAPI 3.1.0, Swagger UI at `/docs`, ReDoc at `/redoc` |
| Web | Vue 3 with TypeScript, built with Vite | Vue 3.5.45, Vite 8.3.8, TypeScript 6.0.3, Vitest 4 |
| Mobile | Kotlin, Jetpack Compose, native Android | Kotlin 2.2.20, Android Gradle Plugin 8.13.0, Gradle 8.14.3, Compose BOM 2025.09.00 |

## Timebox

60 minutes for the whole stack, tests in order. I stopped **after about 40 minutes**, with all five tests reached. I did not write down the start and end times, so the figure is an estimate and there is no time per test.

| Test | Result |
|---|---|
| 1. `/ping` on 8080 | ✅ |
| 2. Database, bad input, restart | ✅ |
| 3. Hook and OpenAPI | ✅ |
| 4. Web page | ✅ |
| 5. Mobile app | ✅ run on an Android emulator, the hardest part (see below) |

I had never used any of these four technologies before. **Starting and checking everything a second time took about 10 minutes**: once the steps are known, this stack is quick to run again.

**Hardest part: the Android app.** Launching the Kotlin app was the main blocker of the run. I work on a Mac, so the app runs in an Android emulator, and getting the build, the emulator and the app talking to each other was confusing: Gradle, the Android SDK, the emulator and the special address `10.0.2.2` (the computer seen from the emulator) are four new things at once. The server (FastAPI), the database (MongoDB) and the web page (Vue) were much easier. For the project, this means the mobile client is where a beginner on this stack loses the most time.

Setup done **before** the clock, as for the other stacks: Docker images (`mongo:8.0`, Trivy), Android SDK and emulator, Gradle 8.14.3. Not counted, but it cost time: the Docker virtual machine (Colima) could not resolve DNS and had to be restarted before the MongoDB image could be pulled.

## Test 1 — `/ping` on port 8080

```
$ PORT=8080 python -m app
$ curl -i http://localhost:8080/ping
HTTP/1.1 200 OK
content-length: 15
content-type: application/json
vary: Origin

{"status":"ok"}
```

`curl ... | xxd` shows the exact 15 bytes `{"status":"ok"}`. There is no `Server` header (`server_header=False` in Uvicorn) and no `X-Powered-By`. Before trusting the answer I checked who owns the port:

```
$ lsof -nP -iTCP:8080 -sTCP:LISTEN
Python  25689 macbook    9u  IPv4 ...  TCP *:8080 (LISTEN)      # the process I had just started
```

| Situation | Observed |
|---|---|
| `PORT` missing | `missing required environment variable PORT`, exit code 1 |
| `PORT=abc` | `PORT must be a number between 1 and 65535, got 'abc'` |
| `POST /ping` | `405` |
| MongoDB down when the server starts | the server **starts anyway**: the driver connects lazily, so `/ping` answers and only the routes that use the database fail (see "Database down" below). Stack B refused to start without its database |

## Test 2 — MongoDB, bad input, restart

MongoDB runs from `compose.yaml` (`docker compose up -d database`) with a root user and password taken from `.env`, which is not committed. `.env.example` lists every setting.

```
$ curl -X POST localhost:8080/areas -H 'Content-Type: application/json' -d '{"everySeconds":2,"message":"drink water"}'
{"everySeconds":2,"message":"drink water","id":"6af8bb32bcf322ded7d3e038"}      HTTP 201
$ curl localhost:8080/areas
[{"everySeconds":2,"message":"drink water","id":"6af8bb32bcf322ded7d3e038"},{"everySeconds":3,"message":"stretch your legs","id":"6af8bb32bcf322ded7d3e039"}]      HTTP 200
```

Six bad requests, all refused with `400` and none saved (the list is unchanged afterwards). The body model refuses unknown fields and wrong types (`extra="forbid"`, `strict=True` in Pydantic), and one handler turns every validation error into the same shape:

| Request | Answer |
|---|---|
| `everySeconds: 0` | `{"error":"invalid request","details":["everySeconds: Input should be greater than or equal to 1"]}` |
| empty `message` | `{"error":"invalid request","details":["message: String should have at least 1 character"]}` |
| misspelled field `everySecond` | `{"error":"invalid request","details":["everySecond: Extra inputs are not permitted","everySeconds: Field required"]}` |
| `everySeconds: "abc"` | `{"error":"invalid request","details":["everySeconds: Input should be a valid integer"]}` |
| JSON cut in the middle | `{"error":"invalid request","details":["18: JSON decode error"]}` |
| no body | `{"error":"invalid request","details":["body: Field required"]}` |

Every answer names the faulty field, like Stack A and unlike Stack B's generic message. The broken-JSON one gives the character position (`18`) instead of a field name: readable for a developer, not for a user.

**Persistence:** I stopped the server, **restarted the database container**, started a new server process (`pid 25926`) and listed the AREAs: the same two AREAs came back. Trap on macOS: `pkill -f 'python -m app'` matches nothing, because the process shows up as `Python -m app`, so the old server keeps answering. Check with `ps` and stop it by pid before testing the restart.

| Choice | Options | Observed | Picked |
|---|---|---|---|
| Driver | `motor` / `pymongo` async / an ODM (Beanie) | `motor` is being replaced by the async API now built into `pymongo` | `pymongo` `AsyncMongoClient`, no ODM: one dependency less, but no schema in the database |
| AREA identifier | MongoDB `ObjectId` / a counter | `ObjectId` needs no extra collection; clients see a 24-character string instead of `1` | `ObjectId`, as a string |

**No schema in the database:** MongoDB accepts any document. All the validation above lives in the server. If another program (or a bug) writes to the collection, nothing stops a malformed AREA. A JSON Schema validator can be set on the collection, I did not try it.

## Test 3 — hook and OpenAPI

An `asyncio` task started with the server reads every AREA from MongoDB each second and fires the ones whose interval has passed. The two AREAs saved before the restart were picked up with no extra code, and no client was open:

```
20:49:28 area.hook area 6af8bb32bcf322ded7d3e038 fired: drink water
20:49:28 area.hook area 6af8bb32bcf322ded7d3e039 fired: stretch your legs
20:49:30 area.hook area 6af8bb32bcf322ded7d3e038 fired: drink water
20:49:31 area.hook area 6af8bb32bcf322ded7d3e039 fired: stretch your legs
20:49:32 area.hook area 6af8bb32bcf322ded7d3e038 fired: drink water
```

The hook runs inside the server process, like Stacks A and B. If one tick fails (database down), it logs a warning and tries again on the next tick instead of dying.

FastAPI serves `/docs` (Swagger UI), `/redoc` and `/openapi.json` (OpenAPI 3.1.0) with no extra package; the request and response shapes come from the Pydantic models.

**The description was wrong at first.** FastAPI documents a `422` on every route that takes a body, but my handler answers `400`, so `/openapi.json` announced an error the server never sends. A test caught it (`test_documented_error_codes_match_what_the_server_sends` failed), which is the kind of check the subject asks for ("a test fails when the implementation and the description disagree"). I fixed it by post-processing the generated description to remove the `422`; the `400` is declared on the route. The test then passed.

## Test 4 — web page

`web/src/App.vue` shows an address field, a "Check" button, the server status and the saved AREAs. The status line is an `aria-live` region and the field has a real `<label>`, a first step towards WCAG AA (not audited).

- `npm run build` (`vue-tsc` type check then Vite): passes, 67 kB of JavaScript (27 kB compressed).
- `npm test`: 2 Vitest tests pass (status and AREA list read from a fake server; "unreachable" shown when the server is down or answers 500).
- CORS: only `WEB_CLIENT_ADDRESS` is allowed.

```
$ curl -si -H 'Origin: http://localhost:5173' localhost:8080/ping   -> 200, access-control-allow-origin: http://localhost:5173
$ curl -si -H 'Origin: http://evil.example' localhost:8080/ping    -> 200, no access-control-allow-origin header
$ curl -si -X OPTIONS -H 'Origin: http://evil.example' -H 'Access-Control-Request-Method: POST' localhost:8080/areas
                                                                    -> 400 Disallowed CORS origin
```

Starlette answers a foreign simple `GET` with `200` but without the CORS header, so the browser refuses to give the answer to the page; Spring (Stack B) answers `403`. Both protect the data, the difference matters only when reading logs.

**Seen in a browser:** the build served with `vite preview` on port 5173, opened in Chrome, "Check" clicked: `Server: ok`, then `Every 2 s: drink water` and `Every 3 s: stretch your legs`. Unlike Flutter Web (Stack B), Vue renders ordinary HTML, so the page text could be read directly, as a screen reader would.

## Test 5 — mobile app

A native Android app in Kotlin with Jetpack Compose: an address field (default `http://10.0.2.2:8080`, the computer seen from the emulator), a "Check" button, the status and the AREAs. The network call uses `HttpURLConnection` and `org.json`, both part of Android, so the app needs no HTTP or JSON library.

`./gradlew assembleDebug` built `app-debug.apk` (9.8 MB), then installed on the `Pixel_7` emulator (Android 14, API 34) with `adb install`, launched, "Check" tapped. The screen showed:

```
AREA, stack C
Server address: http://10.0.2.2:8080
Check
Server: ok
Saved AREAs
Every 2 s: drink water
Every 3 s: stretch your legs
```

The status text is a Compose live region, so TalkBack announces the result. Like Stack B, it needed the `INTERNET` permission and `usesCleartextTraffic` (spike only, a real app uses `https`). 2 JUnit tests on the client logic pass (`./gradlew testDebugUnitTest`).

Tested on an emulator, not on a physical phone.

**Cost of this choice for the project:** Kotlin covers Android only. The web client is a second codebase (Vue), so every screen of the main flow is written twice, in two languages, with two internationalisation setups and two accessibility audits. Stack A shares one language (TypeScript) between server, web and mobile; Stack B shares one Flutter codebase between web and mobile.

## Database down

With the server running, I stopped the MongoDB container:

```
$ curl localhost:8080/ping     -> {"status":"ok"} 200 in 0.004 s
$ curl localhost:8080/areas    -> Internal Server Error 500 after 2.3 s
```

`/ping` keeps saying `ok` while the database is gone, which is why the project needs a real health check (SYS-HEALTH). The `500` waits for the 2-second server selection timeout I set; without it the driver default is 30 seconds. The client sees only `Internal Server Error`, but the full stack trace, with the database address, is printed in the server log. The hook logged `hook tick failed: ServerSelectionTimeoutError` and kept running. When the container came back, `/areas` and the hook worked again with no restart.

## Automated tests

| Part | Tests | Command |
|---|---|---|
| Server | 21 passing: `/ping` body and method, AREA saved and listed, 6 invalid bodies refused and not saved, broken JSON, CORS, `PORT` reading, OpenAPI routes and error codes | `python -m pytest` (needs MongoDB, uses a separate `area_test` database) |
| Web | 2 passing | `npm test` |
| Mobile | 2 passing | `./gradlew testDebugUnitTest` |

The server tests run against the real MongoDB, not a mock, and skip themselves if `MONGO_URL` is not set. `TestClient` prints a deprecation warning (Starlette asks for `httpx2` instead of `httpx`).

## Security scan

Trivy 0.76.2, `docker run --rm -v "$PWD:/src" aquasec/trivy fs --scanners vuln /src`, in each folder (`--skip-dirs` for `.venv` and `node_modules`):

| Part | What Trivy read | Vulnerabilities |
|---|---|---|
| server | `requirements.txt` | 0 |
| web | `package-lock.json` | 0 |
| mobile | nothing at first | — |

Two traps, each of which would give a false "0":

1. **Python:** `requirements.txt` lists only the 3 direct dependencies, so Trivy did not see the 27 others. I scanned the full list from `pip freeze` (30 packages): **0**. A real project needs a lock file with every version (`pip-tools`, `uv` or Poetry).
2. **Gradle:** Trivy reads only `gradle.lockfile`, which Gradle does not write by default. I turned on dependency locking (`dependencyLocking { lockAllConfigurations() }`) and wrote the lock file (255 entries). Trivy then reported **90** (3 CRITICAL, 39 HIGH, 44 MEDIUM, 4 LOW), for example `guava` CVE-2026-102554 and `protobuf-java` CVE-2024-7254. None of them is in the app: the 89 libraries of `releaseRuntimeClasspath`, the ones packed in the APK, scan at **0**. The 90 come from build tools (Kotlin compiler, Android lint, test classpaths). A CI threshold (SEC-DEPS) must be set on the runtime configurations, or every build fails because of tools that never reach the phone.

Also: MongoDB runs with authentication on, but the server connects as the root user. The `MONGO_URL` in `.env` repeats the password.

## Measurements

macOS 26.6.2, Apple Silicon (arm64), 11 cores, 18 GB of memory: not the machines of Stacks A (Windows) and B (Linux), so the numbers are not directly comparable. Taken after the timebox, exit code of every command checked.

| What | Result | Command |
|---|---|---|
| Server "build": install into a new virtual environment | 6.3 s with pip's cache, 7.9 s without | `python3 -m venv v && v/bin/pip install -r requirements.txt` (`--no-cache-dir` for the second) |
| Web build | 1.6 s, then 1.3 s and 1.3 s | `npm run build`, `dist/` removed first |
| Android build, first | 52 s, with dependencies downloaded, unit tests included | `./gradlew assembleDebug testDebugUnitTest` |
| Android build after `clean` | 5.4 s, then 3.7 s | `./gradlew assembleDebug` |
| Android build, nothing changed | 0.7 s | same |
| Server: launch to first answer | 2.07 s the very first time (Python compiling its bytecode), then 0.50, 0.35, 0.39 s | stopwatch from `python -m app` to the first successful `curl /ping` |
| Server memory while waiting | 69 MB | `ps -o rss=`, 10 s after start, hook running |
| MongoDB memory | 102 MB | `docker stats` |
| Python packages | 25 at run time, 30 with test tools | walk of the installed metadata, `pip list` |
| npm packages | 24 at run time, 81 in total, `node_modules` 83 MB | `npm ls --omit=dev --all --parseable`, `npm ls --all`, `du -sh` |
| Android libraries in the APK | 89 | `releaseRuntimeClasspath` lines of `gradle.lockfile` |
| Web build | 88 kB | `du -sh dist` |
| Debug Android app | 9.8 MB | `ls -l app-debug.apk` |
| MongoDB image | 1.27 GB | `docker images mongo:8.0` |
| Lines I wrote | server 163 + 105 tests, web 72 + 25 tests, mobile 200 (Kotlin, manifest, Gradle files) + 24 tests | `wc -l` |

## Limits I know about

- The app was run on an emulator only, not on a physical phone.
- MongoDB has no schema: validation exists only in the server code. Our data (users, workflows with nodes, run records, tokens) is relational, and a workflow must stay consistent when it is saved; this is the main question for the persistence choice.
- The server connects as the MongoDB root user, and the password is written twice in `.env`.
- Python dependencies are not locked (only direct ones are pinned).
- AREAs cannot be deleted. The hook has a one-second resolution and lives in the server process.
- Two client codebases (Vue and Kotlin) for one product, with no shared code.
- The full stack trace with the database address goes to the server log when the database is down.
- Accessibility: Vue gives real HTML and Compose has semantics, but WCAG AA was not audited.

## What I would need to go further

- A JSON Schema validator on the MongoDB collection, a limited database user, and a try of a multi-document transaction (saving a workflow and its nodes together).
- A Python lock file and a Trivy threshold on runtime dependencies only.
- OAuth2 and OIDC login (Authlib), and the `https` setup the mobile app will need.
- Run the app on a physical phone; check that the Compose live region is announced by TalkBack.
- Internationalisation in both clients (`vue-i18n`, Android string resources).

## How to run it

```
cd spikes/stack-c
cp .env.example .env            # then set your own password, in DB_ROOT_PASSWORD and MONGO_URL
docker compose --env-file .env up -d database
cd server && python3 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt
set -a; . ../.env; set +a
.venv/bin/python -m app                              # http://localhost:8080/docs
.venv/bin/python -m pytest                           # server tests
cd ../web && npm install && npm test && npm run build && npx vite preview --port 5173
cd ../mobile && ./gradlew assembleDebug              # app/build/outputs/apk/debug/app-debug.apk
```

The mobile build needs the Android SDK: Gradle finds it through `ANDROID_HOME` or a `local.properties` file (`sdk.dir=...`), which is not committed.
