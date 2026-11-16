# Stack recommendation

Issue #11, task P08. Date: 16/11/2026. Written by FranciscooGarciaa.

Status: **decided**, in the team chat on 16/11 (#10). The team locked the criteria and weights on 16/11, and the four matrices were compared criterion by criterion ([`comparison.md`](../docs/decision/matrixes/comparison.md)):

| Matrix | A | B | C |
|---|---|---|---|
| kamal999A ([`matrix-kamal.md`](../docs/decision/matrixes/matrix-kamal.md)) | 35 | 28 | 29 |
| AlecBeausoleil ([`matrix-alec.md`](../docs/decision/matrixes/matrix-alec.md)) | 35 | 29 | 28 |
| FranciscooGarciaa ([`matrix-francisco.md`](../docs/decision/matrixes/matrix-francisco.md)) | 34 | 28 | 24 |
| vickyg-cmd (scores posted in the team chat) | 34 | 28 | 27 |

All four put A first, and no criterion differs by more than 2 points between two of us, so there was nothing to flag for a meeting.

## Recommendation

**Stack A: React (web), React Native with Expo (mobile), NestJS (server), PostgreSQL (data).**

| Part | Choice | Document |
|---|---|---|
| Server language | TypeScript | `docs/adr/0001-backend-language.md` (#21, kamal999A) |
| Server framework | NestJS | `docs/adr/0002-framework.md` (#22, AlecBeausoleil) |
| Database | PostgreSQL | [`docs/adr/0003-database.md`](../docs/adr/0003-database.md) (#23) |

## Why

1. **Best fit for the need.** Our data is relational (users, subscriptions, workflows, nodes, runs) and PostgreSQL checks it. Errors name the wrong field. The hook reloads saved AREAs after a restart.
2. **One language everywhere.** Server, web and mobile are all TypeScript. Four people can review each other's code, and types for the API can be shared. Stack C needs two client languages, Vue and Kotlin.
3. **The safest result in the scan.** 0 vulnerabilities in server and web, 1 MEDIUM in the mobile tools. Stack B has 4 in its database driver.
4. **The team knows it best.** In the survey so far, it is the only stack where someone has shipped every part (AlecBeausoleil), and I have tried three of its four parts. kamal999A and AlecBeausoleil gave A 5 out of 5 on team strengths (19 of 24 survey points, against 5 for B and 3 for C).
5. **It stays first whatever the weights.** A is first in all four matrices. In my matrix it also stays first with all weights equal (19, 15, 14 out of 25) and without team strengths (30, 26, 22 out of 40).

## Why not the others

- **B (Flutter, Spring Boot, MariaDB)** was the fastest spike (8 min 47 s) and shares one codebase between web and mobile. But Flutter Web draws on a canvas and nobody has checked it can reach WCAG AA, which the subject requires. If it cannot, we would learn it late and rewrite the web client. The server also had no tests, and used 448 MB of memory against 118 MB for A.
- **C (Vue, Kotlin, FastAPI, MongoDB)** gave clear errors, low memory (69 MB) and built-in OpenAPI. But MongoDB does not check our data, and two client codebases double the work on screens, translations and accessibility audits.

## Risks we take with A, and what we do about them

| Risk | Seen in | What we do | When |
|---|---|---|---|
| The mobile app was never run, on a phone or an emulator | Stack A test 5 | run the Expo app on a real phone, against the server on the same Wi-Fi, before writing any screen | first task of M12 |
| Tests share the app's database | Stack A limits | a separate test database | M05, CI |
| Tables built from the code (`synchronize: true`) | Stack A limits | migrations from the first schema | M02 |
| Many npm packages (323 for the server) | Stack A measurements | Trivy in CI with a threshold on runtime dependencies (SEC-DEPS) | M24 |
| Request fields need a decorator to appear in OpenAPI | Stack A test 3 | a contract test that fails when code and description disagree | M26 |

## What would change this recommendation

- The other matrices or the team survey (P04) show a strong team skill in another stack.
- The Expo app cannot reach the server from a phone during the first MVP week. Then we look at React Native without Expo, or at Flutter for mobile only.
