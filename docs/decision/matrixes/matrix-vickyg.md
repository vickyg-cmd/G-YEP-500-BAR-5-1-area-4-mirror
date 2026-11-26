# Decision matrix — vickyg-cmd

Filled alone on 16/11, following [template.md](template.md), before the comparison meeting (#10). Sources: [Stack A](../../../spikes/stack-a/SPIKE.md), [Stack B](../../../spikes/stack-b/SPIKE.md), [Stack C](../../../spikes/stack-c/SPIKE.md), [DISTANCE.md](../../../spikes/DISTANCE.md) and the team survey.

Scale: **5** excellent, nothing missing · **4** good, small gaps · **3** OK, one real risk · **2** weak, several risks · **1** bad, could block the project.

## Summary

Each cell: score, then score × weight. The proof for every score is in the sections below.

| Criterion | Weight | Stack A | Stack B | Stack C |
|---|---|---|---|---|
| Fits the need | ×3 | 4 → 12 | 3 → 9 | 2 → 6 |
| Proof of concept | ×2 | 3 → 6 | 4 → 8 | 4 → 8 |
| Security | ×2 | 4 → 8 | 3 → 6 | 3 → 6 |
| Ecosystem | ×1 | 4 → 4 | 3 → 3 | 4 → 4 |
| Team strengths | ×1 | 4 → 4 | 2 → 2 | 3 → 3 |
| **Weighted total** (max 45) | | **34** | **28** | **27** |

## Fits the need (weight 3)

| Stack | Score | Proof |
|---|---|---|
| A | 4 | PostgreSQL fits our relational data (workflows with nodes). TypeScript in server, web and mobile. React renders real HTML, a solid base for WCAG AA. Gap: the mobile app was never run on a device, so we cannot confirm it works on a phone. |
| B | 3 | One Flutter codebase for web and mobile saves real work. But Flutter Web draws on a canvas and WCAG AA, which the subject requires, is "the main unknown of this stack" (Stack B SPIKE.md). |
| C | 2 | Two real risks: MongoDB has no schema while our data is relational (workflows must stay consistent when saved), and two separate codebases (Vue and Kotlin) mean every screen is written twice, in two languages, with two internationalisation setups. |

## Proof of concept (weight 2)

| Stack | Score | Proof |
|---|---|---|
| A | 3 | 4 of 5 protocol tests demonstrated in 31 minutes, 15 automated server tests. The mobile app was compiled but never run on a device or emulator (DISTANCE.md). |
| B | 4 | All 5 tests demonstrated in 8 min 47 s, mobile app run on an Android emulator. No server tests written during the timebox (Stack B SPIKE.md). |
| C | 4 | All 5 tests demonstrated in about 40 minutes (an estimate, no time per test), mobile app run on an Android emulator, 25 automated tests in total (21 server, 2 web, 2 mobile). One test caught a mismatch between the OpenAPI description and the server (Stack C SPIKE.md). |

## Security (weight 2)

| Stack | Score | Proof |
|---|---|---|
| A | 4 | Trivy: 0 findings in server and web, 1 MEDIUM in mobile build tooling (Expo, denial of service, not in the app itself). Precise `400` messages per field, `X-Powered-By` hidden, CORS limited to our web client (Stack A SPIKE.md). |
| B | 3 | Trivy: 4 findings (3 MEDIUM, 1 LOW) in the MariaDB driver the server runs. The server connects as the database root user. Four of the six invalid requests return a generic message instead of naming the field (Stack B SPIKE.md). |
| C | 3 | Trivy: 0 at runtime. But the server connects as the MongoDB root user, the database password is repeated twice in `.env`, and a full stack trace with the database address goes to the log when the database is unreachable (Stack C SPIKE.md). |

## Ecosystem (weight 1)

| Stack | Score | Proof |
|---|---|---|
| A | 4 | Official NestJS packages for database, scheduler, OpenAPI and validation all worked on the first try. One small gap: OpenAPI requires an `@ApiProperty` decorator per field (Stack A SPIKE.md). |
| B | 3 | Spring covers every need and springdoc documents fields without extra annotations. But the Spring Initializr version id (`4.1.2.RELEASE`) did not exist on Maven Central and lost one build cycle, and the `material.dart` Flutter import is already deprecated (Stack B SPIKE.md). |
| C | 4 | OpenAPI is built into FastAPI with no extra package, and Pydantic validation is strong out of the box. The `motor` driver is being replaced by the async `pymongo` API, and the generated OpenAPI description needed one manual fix (`422` → `400`), but both are small gaps (Stack C SPIKE.md). |

## Team strengths (weight 1)

Survey answers (N = 0, T = 1, S = 2 points). Scores reflect the full team survey.

| Stack | Score | Proof |
|---|---|---|
| A | 4 | I shipped React, React Native and PostgreSQL, and tried NestJS. The team is strong on this stack; NestJS is the main gap for me. |
| B | 2 | I shipped Flutter Web and tried Flutter, but Spring Boot and MariaDB are new to me. The team has little backend experience here. |
| C | 3 | I shipped Vue and Kotlin, the two client technologies, and tried FastAPI and MongoDB. The client side is well covered; the backend is new to me. |

## Notes

- I did not run any of the three spikes myself, so my scores come entirely from the SPIKE.md files and DISTANCE.md.
- The comparison was run on three different machines (Windows, Linux, macOS), so I did not compare build or start times across stacks.
- Stack A's weakest point in my matrix is Proof of concept, because its mobile app was never run. That is the first thing to verify if the team chooses Stack A.
