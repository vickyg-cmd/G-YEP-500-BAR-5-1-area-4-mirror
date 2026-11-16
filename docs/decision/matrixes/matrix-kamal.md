# Decision matrix   kamal999A

Filled alone on 16/11, following [template.md](template.md), before the comparison meeting (#10). Sources: [Stack A](../../../spikes/stack-a/SPIKE.md), [Stack B](../../../spikes/stack-b/SPIKE.md), [Stack C](../../../spikes/stack-c/SPIKE.md) and the team survey.

Scale: **5** excellent, nothing missing · **4** good, small gaps · **3** OK, one real risk · **2** weak, several risks · **1** bad, could block the project.

## Summary

Each cell: score, then score × weight. The proof for every score is in the sections below.

| Criterion | Weight | Stack A | Stack B | Stack C |
|---|---|---|---|---|
| Fits the need | ×3 | 4 → 12 | 3 → 9 | 3 → 9 |
| Proof of concept | ×2 | 3 → 6 | 4 → 8 | 4 → 8 |
| Security | ×2 | 4 → 8 | 3 → 6 | 3 → 6 |
| Ecosystem | ×1 | 4 → 4 | 3 → 3 | 4 → 4 |
| Team strengths | ×1 | 5 → 5 | 2 → 2 | 2 → 2 |
| **Weighted total** (max 45) | | **35** | **28** | **29** |

## Fits the need (weight 3)

| Stack | Score | Proof |
|---|---|---|
| A | 4 | Every need covered: AREAs in PostgreSQL, hooks restarted after a restart, OpenAPI page, web page, mobile app. TypeScript in all three parts. React renders real HTML, a good base for WCAG AA. |
| B | 3 | One Flutter codebase for web and mobile, a real saving. But Flutter Web draws on a canvas, and WCAG AA, which the subject requires, is "the main unknown of this stack" in its SPIKE.md. |
| C | 3 | Vue and Kotlin both give accessible screens. But MongoDB has no schema while our data is relational (workflows with nodes), and two separate clients mean every screen is written twice. |

## Proof of concept (weight 2)

| Stack | Score | Proof |
|---|---|---|
| A | 3 | All 5 tests reached in 31 minutes, 15 server tests. But the mobile app was only compiled, never run on a device or emulator. |
| B | 4 | All 5 tests reached in 8 min 47 s, the mobile app run on an emulator. But no server tests. |
| C | 4 | All 5 tests reached, the mobile app run on an emulator, 25 tests in total, one of which caught an OpenAPI mismatch. But the time is an estimate (about 40 minutes), with no time per test. |

## Security (weight 2)

| Stack | Score | Proof |
|---|---|---|
| A | 4 | Trivy: server 0, web 0, mobile 1 MEDIUM in the Expo build tooling. Precise `400` messages, `X-Powered-By` hidden, CORS limited to our web client. |
| B | 3 | Trivy: 4 findings (3 MEDIUM, 1 LOW) in the MariaDB driver the server runs. The server connects as `root`. Four of the six invalid requests get the same generic message. |
| C | 3 | Trivy: 0 in everything that runs. But the server connects as the MongoDB root user, a stack trace with the database address goes to the log, and Python dependencies are not locked. |

## Ecosystem (weight 1)

| Stack | Score | Proof |
|---|---|---|
| A | 4 | The official NestJS packages for the database, the scheduler, OpenAPI and validation all worked the first time. OpenAPI needs one decorator per field. |
| B | 3 | Spring covers every need, and springdoc describes the fields with no annotation. But Spring Initializr returned a version id Maven could not find, and a Flutter import is already deprecated. |
| C | 4 | OpenAPI is built into FastAPI and Pydantic validation is strong. But the generated description needed a manual fix (`422` against `400`), and the `motor` driver is being replaced. |

## Team strengths (weight 1)

Survey answers of the four members, from before the spikes (N = 0, T = 1, S = 2 points). Maximum 32 per stack.

| Stack | Score | Proof |
|---|---|---|
| A | 5 | 26 points: three members had shipped React, React Native and PostgreSQL, two had shipped NestJS. |
| B | 2 | 8 points: Flutter tried by all four, Flutter Web shipped by one member, Spring Boot and MariaDB never used. |
| C | 2 | 9 points, level with B: one member had shipped Vue and Kotlin, MongoDB tried by three, FastAPI by two. Most of the experience rests on one person. |

## Notes

- I ran the Stack A spike myself, so I may favour it. Stack A has the weakest proof of concept: its mobile app was never run.
- The three spikes ran on three different machines (Windows, Linux, macOS), so I did not score build times, start times or memory against each other.
- Team strengths uses the four survey answers. Francisco's "T" for FastAPI may be N before his spike; Stack C would then have 8 points, and its score would stay 2.
- Without Team strengths, A still leads: 30 against 26 for B and 27 for C.
