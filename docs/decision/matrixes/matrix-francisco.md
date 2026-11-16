# Decision matrix — FranciscooGarciaa

Issue #8. Date: 16/11/2026. My own matrix, built only from what the three spikes measured (`spikes/stack-a/SPIKE.md`, `spikes/stack-b/SPIKE.md`, `spikes/stack-c/SPIKE.md`).

## Criteria, weights and scale (agreed by the team on 16/11)

The five criteria are the ones named in [`spikes/PROTOCOL.md`](../../../spikes/PROTOCOL.md), so each score points to a test.

| Criterion | Weight (1 to 3) | What it means for AREA |
|---|---|---|
| Fits the need | 3 | hooks running with no client, data that survives a restart, clear errors, two clients that can reach WCAG AA, a data model that suits users, workflows, nodes and runs |
| Proof of concept | 2 | how far the stack got in the 60 minutes, and what was really checked (browser, emulator, phone) |
| Security | 2 | known vulnerabilities, CORS, what leaks in headers and logs, database user |
| Ecosystem | 1 | OpenAPI, OAuth2/OIDC libraries, database libraries, how stable the tools are |
| Team strengths | 1 | what the team already knows, from the survey |

Scores:

- 5 = excellent, nothing missing
- 4 = good, small gaps
- 3 = OK, one real risk
- 2 = weak, several risks
- 1 = bad, could block the project

Total = sum of score × weight. The maximum is 45.

## Scores

| Criterion | Weight | A — React, React Native, NestJS, PostgreSQL | B — Flutter, Spring Boot, MariaDB | C — Vue, Kotlin, FastAPI, MongoDB |
|---|---|---|---|---|
| Fits the need | 3 | 4 | 3 | 2 |
| Proof of concept | 2 | 3 | 5 | 4 |
| Security | 2 | 4 | 2 | 2 |
| Ecosystem | 1 | 4 | 3 | 4 |
| Team strengths | 1 | 4 | 2 | 2 |
| **Total (out of 45)** | | **34** | **28** | **24** |

## Why each score

### Fits the need (weight 3)

- **A — 4, small gaps.** PostgreSQL is relational, which matches our data (a user has subscriptions and workflows, a workflow has nodes, a node has runs). The hook reloads every saved AREA after a restart. Errors name the wrong field (`property everySecond should not exist`). One language, TypeScript, for server, web and mobile. Gaps: tests share the app's database, and tables are built from the code instead of migrations.
- **B — 3, one real risk.** One Flutter codebase for web and mobile is a real gain. The risk: Flutter Web draws on a canvas, and nobody knows yet if it can reach WCAG AA, which the subject requires (AlecBeausoleil's architecture question). Small gap: four bad inputs out of six share one generic message.
- **C — 2, several risks.** Errors name the field and Vue renders real HTML. But two risks: MongoDB has no schema, so only our code keeps a workflow and its nodes consistent; and Kotlin covers Android only, so every screen is written twice, in two languages, with two translation setups and two accessibility audits.

### Proof of concept (weight 2)

- **A — 3, one real risk.** All 5 tests reached in 31 minutes, 15 server tests. The risk: the mobile app was built but never run, on a phone or an emulator.
- **B — 5, nothing missing.** All 5 tests reached in 8 minutes 47 seconds, the app run on an Android emulator, the page checked in a browser.
- **C — 4, small gaps.** All 5 tests reached in about 40 minutes, app run on an emulator, page checked in a browser, 21 server tests. Gap: I did not write down the time of each test, so the 40 minutes is an estimate.

### Security (weight 2)

- **A — 4, small gaps.** Trivy: 0 in server and web, 1 MEDIUM in the mobile tools (`minimatch`). CORS allows only our web client. `X-Powered-By` turned off.
- **B — 2, several risks.** 4 vulnerabilities (3 MEDIUM, 1 LOW) in the MariaDB driver that Spring Boot chooses, so we must override its version. The server connects to the database as `root`.
- **C — 2, several risks.** 0 in what really runs, but two traps give a false "0" (Python has no lock file, Gradle writes none by default). The server connects as the MongoDB root user, the password is written twice in `.env`, and a database failure prints the database address in the log.

### Ecosystem (weight 1)

- **A — 4, small gaps.** TypeORM is the integration NestJS documents, Passport for OAuth2 and OIDC, `@nestjs/swagger` for OpenAPI. Gaps: each request field needs a decorator to appear in the description, and the server pulls in many packages (323).
- **B — 3, one real risk.** springdoc builds the description with no extra annotation, and Spring Security covers OAuth2. The risk is tool stability: the Spring Boot version id given by Spring Initializr did not exist on Maven Central, the Flutter `material.dart` import is already deprecated, and Maven Central blocked the Trivy scan for 30 minutes.
- **C — 4, small gaps.** OpenAPI is built into FastAPI, Authlib for OAuth2. Gaps: the generated description announced a `422` the server never sends (caught by a test), and `motor` is being replaced by the async API of `pymongo`.

### Team strengths (weight 1)

From the team survey (test 8, task P04). N = never used, T = tried, S = shipped. My answers are what I had used before the spikes.

| Stack | Technology | AlecBeausoleil | FranciscooGarciaa |
|---|---|---|---|
| A | React | S | T |
| A | React Native | S | T |
| A | NestJS | S | N |
| A | PostgreSQL | S | T |
| B | Flutter Web | T | N |
| B | Flutter | T | T |
| B | Spring Boot | N (before his spike) | N |
| B | MariaDB | N (before his spike) | N |
| C | Vue | N | N |
| C | Kotlin | N | N |
| C | FastAPI | N | T |
| C | MongoDB | T | N |

- **A — 4, small gaps.** The only stack where someone has shipped every part. I have tried three of its four parts; NestJS is new to me.
- **B — 2, several risks.** Nobody has shipped any part. Flutter was only tried, Spring Boot and MariaDB were new before the spike.
- **C — 2, several risks.** Nobody has shipped any part, and nobody had used Vue or Kotlin before my spike.

## Does the result depend on the weights?

| Weights | A | B | C |
|---|---|---|---|
| Agreed weights (3, 2, 2, 1, 1), out of 45 | 34 | 28 | 24 |
| All weights equal to 1, out of 25 | 19 | 15 | 14 |
| Without team strengths, out of 40 | 30 | 26 | 22 |

A stays first in the three cases. B is ahead of A only on proof of concept: for B to win, that criterion would need a weight above 5, outside our 1 to 3 scale.
