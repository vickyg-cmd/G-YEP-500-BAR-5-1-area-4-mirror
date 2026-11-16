# Decision matrix — AlecBeausoleil

Filled before the comparison meeting (#10), following [template.md](template.md). Sources: [Stack A](../../../spikes/stack-a/SPIKE.md), [Stack B](../../../spikes/stack-b/SPIKE.md), [Stack C](../../../spikes/stack-c/SPIKE.md) and the team survey.

Scale: **5** excellent, nothing missing · **4** good, small gaps · **3** OK, one real risk · **2** weak, several risks · **1** bad, could block the project.

## Summary

Each cell: score, then score × weight. The proof for every score is in the sections below.

| Criterion | Weight | Stack A | Stack B | Stack C |
|---|---|---|---|---|
| Fits the need | ×3 | 4 → 12 | 3 → 9 | 3 → 9 |
| Proof of concept | ×2 | 3 → 6 | 4 → 8 | 4 → 8 |
| Security | ×2 | 4 → 8 | 3 → 6 | 3 → 6 |
| Ecosystem | ×1 | 4 → 4 | 4 → 4 | 4 → 4 |
| Team strengths | ×1 | 5 → 5 | 2 → 2 | 2 → 2 |
| **Weighted total** (max 45) | | **35** | **29** | **29** |

## Fits the need (weight 3)

| Stack | Score | Proof |
|---|---|---|
| A | 4 | Every need is covered: AREAs saved in PostgreSQL and reloaded after a restart, a hook, the OpenAPI page at `/docs`, a React web page and an Expo mobile app. React renders real HTML, a good base for WCAG AA. Small gaps: the mobile app was never run, and nobody audited accessibility. |
| B | 3 | Covers the database (MariaDB through JPA), the hook, OpenAPI (springdoc), and web and Android from **one Flutter codebase**, a real saving. One real risk: Flutter Web draws on a canvas, and WCAG AA, which the subject requires, is the main thing I could not test. |
| C | 3 | Covers the database, the hook, OpenAPI, a Vue web page and a native Kotlin app. One real risk: MongoDB has no schema while our data (workflows with nodes) is relational. Also, Vue and Kotlin are two codebases in two languages, so every screen of the main flow is written twice. |

## Proof of concept (weight 2)

| Stack | Score | Proof |
|---|---|---|
| A | 3 | All 5 tests reached and 15 server tests passing. But test 5 was only compiled (type check and iPhone bundle build), never run on a device, so one test target was not demonstrated. |
| B | 4 | All 5 tests reached: the Android app ran on an emulator and showed the status and the AREAs, and the web page was checked in a browser. Server tests (15, against the real database) were added after the timebox, and the client has 2 widget tests. |
| C | 4 | All 5 tests reached, the Android app run on an emulator, 25 automated tests in total, one of which caught an OpenAPI mismatch. Gap: the time is an estimate (about 40 minutes), with no time per test. |

## Security (weight 2)

| Stack | Score | Proof |
|---|---|---|
| A | 4 | Trivy: server 0, web 0, mobile 1 MEDIUM (`minimatch`, in the Expo tooling). Precise `400` messages, `X-Powered-By` hidden, CORS limited to our web client. |
| B | 3 | Trivy: 4 findings (3 MEDIUM, 1 LOW) in `mariadb-java-client` 3.5.10, a runtime dependency pinned by Spring Boot, fixed in 3.5.11. The server connects as the database root user. CORS is limited to our client (`403` for other sites), and no `Server` or `X-Powered-By` header. |
| C | 3 | Trivy: 0 in everything that runs (90 in the Gradle build tools, 0 in the 89 libraries inside the APK). But the server connects as the MongoDB root user, a stack trace with the database address goes to the log when the database is down, and Python dependencies are not locked. |

## Ecosystem (weight 1)

| Stack | Score | Proof |
|---|---|---|
| A | 4 | The official NestJS packages for the database (TypeORM), the scheduler, OpenAPI and validation all worked. Small gap: OpenAPI needs one decorator per field. |
| B | 4 | Spring Data JPA, scheduling and springdoc all worked, and springdoc describes the fields with no annotation. Small gaps: Spring Initializr gave a version id Maven could not find, and `material.dart` is already deprecated in Flutter 3.50. |
| C | 4 | FastAPI has OpenAPI built in and Pydantic validation is strong. Small gaps: the generated description announced a `422` the server never sends and needed a manual fix, and the `motor` driver is being replaced by the async API of `pymongo`. |

## Team strengths (weight 1)

Survey answers of the four members, from before the spikes (N = 0, T = 1, S = 2 points). Maximum 32 points per stack. I first scored with the two answers that were posted at the time (11, 3 and 2 points out of 16), then recounted with all four.

| Stack | Score | Proof |
|---|---|---|
| A | 5 | 26 points: I have shipped all four technologies, three members had shipped React, React Native and PostgreSQL, and two had shipped NestJS. |
| B | 2 | 8 points: Flutter tried by all four, Flutter Web shipped by one member, Spring Boot and MariaDB never used by anyone. |
| C | 2 | 9 points, level with B: Vue and Kotlin shipped by one member, MongoDB tried by three, FastAPI by two. Most of the experience rests on one person. My first score was 1, when only two answers were counted. |

## Notes

- I ran the Stack B spike, so I may favour it. Its score is 29, level with C and 6 points behind A.
- I did not score build times, start times or memory against each other: the three spikes ran on three different machines (Windows, Linux, macOS), and the times were taken in different ways.
- Team strengths now uses the four survey answers. Francisco's "T" for FastAPI may have been "N" before his spike; Stack C would then have 8 points, and its score would stay 2.
- Stack B's two weak points are Flutter Web accessibility and the MariaDB driver findings. The first is the most serious, because switching the web client later means rewriting every page.
- Without Team strengths, A still leads: 30 against 27 for B and 27 for C.
