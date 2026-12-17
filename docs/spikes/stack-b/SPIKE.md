# Spike: Stack B — Flutter Web, Flutter, Spring Boot, MariaDB

Date: 14 November 2026, following [`../PROTOCOL.md`](../PROTOCOL.md).

| Part | Technology | Version |
|---|---|---|
| Server | Spring Boot, Spring MVC, Java 17 | Spring Boot 4.1.2, `javac` 17.0.17 |
| Data | MariaDB in Docker, through Spring Data JPA (Hibernate) | MariaDB 11.4.13, `mariadb-java-client` 3.5.10 |
| API description | springdoc-openapi | 3.2.0 (OpenAPI 3.1.0) |
| Web and mobile | Flutter, **one project** built for web and for Android | Flutter 3.50.0, Dart 3.14.0, `http` ^1.6.0 |

One Flutter project (`client/`) serves tests 4 and 5, instead of the separate `web/` and `mobile/` folders of the protocol, because Flutter builds both targets from the same code. The two tests are the same screen, run on the two targets.

## Timebox

60 minutes allowed, from 15:33:50. All five tests were reached at **15:42:37, after 8 minutes 47 seconds**. The first build of the Android app took 3 minutes 11 seconds of that, mostly downloads.

| Test | Time | Result |
|---|---|---|
| 1. `/ping` | 15:33:50–15:35:45 | ✅ (includes starting MariaDB, see below) |
| 2. Database, bad input, restart | 15:35:52–15:36:11 | ✅ |
| 3. Hook and OpenAPI | 15:36:34–15:37:11 | ✅ |
| 4. Web page | 15:37:11–15:38:42 | ✅ built, tested and served; checked in my browser after the timebox |
| 5. Mobile app | 15:38:42–15:42:37 | ✅ run on an Android emulator |

Setup done **before** the clock (as agreed, install time does not count): Flutter SDK, Android SDK and emulator, Docker images. Not counted, but it was the largest cost of this stack: the Flutter and Android toolchain is several GB, and the old `sdkmanager --licenses` step no longer exists in the new Android command-line tools.

## What consumed the most minutes

I stopped because all five tests were reached, not because the 60 minutes ran out. From the time log (8 minutes 47 seconds in total):

| Test | Minutes | What took the time |
|---|---|---|
| 5. Mobile app | 3 min 55 s | the first Android build, 3 min 11 s of it: Gradle and the Android NDK were downloaded during the timebox. Then installing the app, starting it and tapping "Check" |
| 1. `/ping` | 1 min 55 s | generating the project, one failed build, and starting MariaDB |
| 4. Web page | 1 min 31 s | writing the screen and two widget tests, a 15 s web build, and the CORS setting |
| 3. Hook and OpenAPI | 37 s | adding springdoc and the scheduled task |
| 2. Database, bad input, restart | 19 s | the six bad requests and the restart check |

The rows add up to 8 min 17 s; the other 30 s are the gaps between tests.

Two things cost more than their size, and both would cost a new member of the team the same:

- **The Android toolchain.** The Flutter and Android downloads are the largest cost of this stack. Only the SDK was installed before the clock, so the NDK and Gradle came in the middle of test 5.
- **A server that cannot start without its database.** With JPA and MariaDB on the classpath, Spring refuses to start without a database, so MariaDB had to be running before `/ping` could be tested at all. The one failed build came from the version id that Spring Initializr gave (`4.1.2.RELEASE`), which does not exist on Maven Central: the artifact is `4.1.2`.

## Test 1 — `/ping`

```
$ PORT=8081 java -jar target/server-0.0.1-SNAPSHOT.jar
$ curl -i http://localhost:8081/ping
HTTP/1.1 200
Content-Type: application/json
Content-Length: 15

{"status":"ok"}
```

`curl ... | xxd` shows the exact 15 bytes `{"status":"ok"}`. First answer **3.1 to 3.3 s** after launch, three runs.

I used port **8081** and MariaDB port **3307**, because on this machine Jenkins holds 8080 and the system MariaDB holds 3306. Before trusting the answer I checked who owns the port:

```
$ ss -ltnp | grep :8081
LISTEN 0 100 *:8081 *:*  users:(("java",pid=9892,fd=19))     # the pid I had just started
```

| Choice | Options tried | Observed | Picked |
|---|---|---|---|
| Spring Boot version | the id Spring Initializr returned (`4.1.2.RELEASE`) / the version on Maven Central | the project generated with `4.1.2.RELEASE`, and Maven failed: `Could not find artifact ...spring-boot-starter-parent:pom:4.1.2.RELEASE`. The artifact is `4.1.2`. One build cycle lost | `4.1.2` |
| `PORT` missing | `server.port=${PORT}` (no default) | `APPLICATION FAILED TO START`, `Failed to bind properties under 'server.port'... Value: "${PORT}"`, so the server refuses to start | no default |
| Starting without a database | JPA and MariaDB on the classpath, no database | the server does not start: `Failed to configure a DataSource: 'url' attribute is not specified`. `/ping` needs the database to be up, unless the data source is excluded | start MariaDB first |

`POST /ping` answers `405`, an unknown route `404`, and there is no `X-Powered-By` or `Server` header.

## Test 2 — MariaDB, bad input, restart

MariaDB runs from `compose.yaml` (`docker compose up -d database`). The password comes from `.env`, which is not committed. `.env.example` lists every setting.

```
$ curl -X POST http://localhost:8081/areas -H 'Content-Type: application/json' -d '{"everySeconds":2,"message":"drink water"}'
{"everySeconds":2,"message":"drink water","id":1}                      HTTP 201
$ curl http://localhost:8081/areas
[{"everySeconds":2,"message":"drink water","id":1}]                    HTTP 200
```

Six bad requests, all refused with `400` and none saved (the list still holds one AREA afterwards):

| Request | Answer |
|---|---|
| `everySeconds: 0` | `{"details":["everySeconds must be at least 1"],"error":"invalid request"}` |
| empty `message` | `{"details":["message must not be empty"],"error":"invalid request"}` |
| misspelled field `everySecond` | `{"error":"request body is not valid JSON for this endpoint"}` |
| `everySeconds: "abc"` | same message |
| JSON cut in the middle | same message |
| no body | same message |

The last four share one generic message. Stack A's NestJS says which property is wrong (`property everySecond should not exist`). Here that detail would need more code.

**Persistence:** I stopped the server, **restarted the database container**, started the server again (a new process, `pid 10523`), and listed the AREAs: `[{"everySeconds":2,"message":"drink water","id":1}]`. The data comes from the database, not from memory.

## Test 3 — hook and OpenAPI

A `@Scheduled(fixedRate = 1000)` method reads every saved AREA from the database each second and fires the ones whose interval has passed. AREA 1, saved before a restart, was picked up again without any extra code. No client was open:

```
15:36:42  area 1 fired: drink water
15:36:43  area 2 fired: stretch your legs
15:36:45  area 1 fired: drink water
15:36:47  area 2 fired: stretch your legs
15:36:48  area 1 fired: drink water
```

The intervals jitter: AREA 1 (every 2 s) fired 3, 3, 2 seconds apart, because the tick is one second long. Enough for a spike, not for a precise timer.

springdoc serves the browsable page (`/swagger-ui.html`, HTTP 200) and `/v3/api-docs` (HTTP 200, OpenAPI 3.1.0), which lists `/areas` and `/ping`. The request fields came from the code with no extra annotation. I did not check whether the error responses (`400`) appear in the description. The `springdoc` 3.x line is the one that supports Spring Boot 4.

## Test 4 — web page

`client/lib/main.dart` shows an address field, a "Check" button, the server status and the saved AREAs. What was checked:

- `flutter test`: 2 widget tests pass (status and AREA list shown with a fake server; "unreachable" shown instead of a crash).
- `flutter build web`: builds, and the build is served at `http://localhost:5173`.
- CORS, from a browser's point of view:

```
$ curl -si -H 'Origin: http://localhost:5173' http://localhost:8081/ping   -> 200, Access-Control-Allow-Origin: http://localhost:5173
$ curl -si -H 'Origin: http://evil.example'  http://localhost:8081/ping   -> 403 Invalid CORS request
```

Only our own web client may read the answers; the allowed address comes from `WEB_CLIENT_ADDRESS`.

**Seen in a browser:** a headless Firefox screenshot came back blank, so it proved nothing. After the timebox I opened `http://localhost:5173` in my browser and clicked "Check". The page showed `Server: ok` and the two saved AREAs (`Every 2 s: drink water`, `Every 3 s: stretch your legs`), so the browser could read the server's answers across origins.

| Choice | Options | Observed | Picked |
|---|---|---|---|
| Material import | `package:flutter/material.dart` / `package:material_ui/material_ui.dart` | `flutter analyze` reports the first as deprecated since Flutter 3.47 | left as is in the spike |

## Test 5 — mobile app

The same app, built with `flutter build apk --debug` and installed on an Android 36 emulator (Pixel 7 profile, hardware-accelerated). The default address on Android is `http://10.0.2.2:8081`, because the emulator reaches the computer at `10.0.2.2`. After tapping "Check" the screen showed:

```
Server address: http://10.0.2.2:8081
Server: ok
Saved AREAs
  Every 2 s: drink water
  Every 3 s: stretch your legs
```

Two Android settings were needed, both in `AndroidManifest.xml`: the `INTERNET` permission (Flutter only adds it for debug builds) and `usesCleartextTraffic` (Android blocks plain `http://` by default). The cleartext setting is for the spike only; a real app uses `https`.

Tested on an emulator, not on a physical phone.

## Automated tests

- Client: 2 widget tests, passing (`flutter test`).
- Server: 15 tests passing (`./mvnw test`), **written after the timebox**. They use Spring's `MockMvc` against the real MariaDB, in a separate database (`area_test`, created on first run) so the app's own AREAs are never touched:
  - `/ping`: exact 15-byte body and JSON label, `POST` refused with `405`, unknown route `404`
  - `/areas`: an AREA is saved with an id and listed, and read back from the database and not from memory
  - bad input: six bad bodies (interval 0, empty message, missing field, misspelled field, text instead of a number, JSON cut in the middle) and a missing body are each refused with `400` and none is saved; the invalid field is named in the error
  - the hook fires a saved AREA with no client call
  - CORS: our web client's origin is allowed, another site gets `403`
  - the OpenAPI description lists `/ping` and `/areas`

  The tests skip themselves when `DB_ROOT_PASSWORD` is not set, so `./mvnw test` still passes without a database (10 methods skipped). I checked that they can fail: changing `WEB_CLIENT_ADDRESS` made the CORS test fail with `expected 200 but was 403`. I also checked that the app's own database kept its 2 AREAs after a full run.

  Not covered: a real server restart and a missing `PORT` (both checked by hand in tests 1 and 2), and whether the OpenAPI description documents the `400` answers.

`flutter analyze`: 1 info (the deprecated import above).

## Security scan

`docker run --rm -v "$PWD:/src" aquasec/trivy fs --scanners vuln /src`, Trivy 0.76.2, run in `server/` and in `client/`:

| Part | Vulnerabilities |
|---|---|
| client (`pubspec.lock`) | 0 |
| server (`pom.xml`) | 4: 3 MEDIUM, 1 LOW, all in `org.mariadb.jdbc:mariadb-java-client` 3.5.10, fixed in 3.5.11 |

The four findings are CVE-2026-119210 (information disclosure through a bypass of local file validation), CVE-2026-119276 (denial of service through uncontrolled memory allocation), CVE-2026-119281 (bypass through unvalidated character set changes) and CVE-2026-119280 (LOW, denial of service during XA recovery). The driver version is chosen by Spring Boot, so the fix is to override it in the `pom.xml`. I did not do it, to keep the spike's result as found.

**The first server scan failed:** Trivy looks up Maven metadata online, and Maven Central answered `429 Too Many Requests` and blocked this IP for 30 minutes. It worked after mounting the local Maven cache into the container (`-v "$HOME/.m2:/root/.m2:ro"`). In a CI pipeline this would need a cached `~/.m2`, or the scan fails for a reason unrelated to the code.

## Measurements

Linux (Fedora 41), 24 cores, 31 GB of memory, not the Windows machine of Stack A, so the numbers are not directly comparable. Taken after the timebox, with the exit code of every build checked.

| What | Result | Command |
|---|---|---|
| Server build, cold | 14.7 s, with dependencies downloaded | `./mvnw -q -DskipTests package` |
| Server build, warm | 2.4 s (three runs, same value) | same with `-o`, `target/` removed first |
| Web build, cold | 15.0 s | `flutter build web` |
| Web build, warm | 16.5 s (three runs: 16.8, 16.5, 16.5) | same, `build/web` removed first |
| Android build, cold | 3 min 11 s, with Gradle and the Android NDK downloaded | `flutter build apk --debug` |
| Android build, warm | not measured: 2 to 3 s is Gradle finding everything up to date | |
| Server: launch to first answer | 3.1 to 3.3 s (three runs) | stopwatch from `java -jar` to the first successful `curl /ping` |
| Server memory while waiting | 448 MB | `grep VmRSS /proc/<pid>/status`, 10 s after start, hook running |
| Server jar | 55.3 MB, 83 runtime libraries inside | `unzip -l ... \| grep -c 'BOOT-INF/lib/.*\.jar'` |
| Flutter packages | 23 runtime, 36 with dev tools | `flutter pub deps --style=list` (`--no-dev` for the first) |
| Web build | 41 MB | `du -sh build/web` |
| Debug Android app | 142 MiB (149 MB) | `ls -l app-debug.apk` |
| MariaDB image | 334 MB | `docker images mariadb:11.4` |
| Lines I wrote | server 218 (Java and properties, including the 16-line `ServerApplication` that Spring Initializr generated), client 107 + 35 tests, server tests 153 (added after the timebox) | `wc -l` |

A first warm build series showed 0.96 s: those runs had failed instantly (`maven-clean-plugin` is not cached offline) and left the previous jar in place. I discarded them and removed `clean` from the command.

## Limits I know about

- The app was not run on a physical phone, only on an emulator.
- The server tests were written after the timebox, so they say nothing about how long this stack takes to test.
- The server connects as the MariaDB `root` user, and the tables are built from the code (`ddl-auto=update`). A real project needs a limited user and migrations.
- AREAs cannot be deleted. The hook has a one-second resolution.
- Memory is high for what the server does (448 MB, against 118 MB for Stack A's Node server). The JVM sizes its heap from the machine's memory, so a limit would be set in Docker.
- Accessibility: Flutter Web draws on a canvas. I did not test WCAG AA, which the subject requires. It is the main unknown of this stack.
- Flutter's `material.dart` import is already deprecated in the version tested, so the framework is moving fast.

## What I would need to go further

- Audit the web page for WCAG AA (screen reader and an accessibility tool).
- Run the app on a physical phone.
- Migrations instead of `ddl-auto`, and a limited database user.
- Try OAuth2 and OIDC login with Spring Security, and the `https` setup the mobile app will need.

## How to run it

```
cd spikes/stack-b
cp .env.example .env            # then set your own password
docker compose up -d database
cd server && ./mvnw -q -DskipTests package
set -a; source ../.env; set +a
java -jar target/server-0.0.1-SNAPSHOT.jar           # http://localhost:8081/swagger-ui.html
./mvnw test                                          # server tests, need the database above
cd ../client && flutter build web                    # serve build/web, e.g. on port 5173
flutter build apk --debug                            # build/app/outputs/flutter-apk/app-debug.apk
```
