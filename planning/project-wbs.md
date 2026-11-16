# Project WBS

Status: **proposed**, waiting for the agreement of the whole team. Date: 14/11/2026.

Milestones: Plan **16/11**, MVP **01/12**, Final **05/01**.

## How to read it

- **Duration:** working days (Monday to Friday). These are our estimates, not measurements. At the MVP we compare them with what really happened, as the subject asks for an updated plan.
- **Predecessors:** tasks that must be finished before this one can start.
- **Owner:** from 17/11, each member owns the tasks of their feature bundle in [feature-selection.md](feature-selection.md): bundle 1 vickyg-cmd, bundle 2 FranciscooGarciaa, bundle 3 kamal999A, bundle 4 AlecBeausoleil. This split is proposed by kamal999A: each owner confirms it or swaps in task P10.
- **Dates:** each task starts as soon as its predecessors are finished and its owner is free.
- Until the MVP, tasks are small and precise. After the MVP they are larger, because we re-plan them at the MVP with real numbers.

## Assumptions to confirm as a team

1. We work Monday to Friday, and weekends are buffer. Only the Plan weekend (14–15/11) is worked, because of the 16/11 deadline.
2. **Holidays:** no work 24–27/12 and 31/12–03/01, but we work **28–30/12**. With a full break from 24/12 to 03/01, the schedule ends 2 working days after the final deadline. The other way out is dropping one feature at the MVP revision.
3. A task is finished when its tests (success and failure paths) pass, CI is green, and its pull request is reviewed and merged.
4. Task names do not depend on the stack. We adjust them once `decision/RECOMMENDATION.md` is written.
5. Services 1 to 4 get their real names in task P11.

## Phase 1 — Plan (14/11 to 16/11)

| Id | Task | Duration | Predecessors | Owner | Dates |
|---|---|---|---|---|---|
| P01 | Stack A spike: React, React Native, NestJS, PostgreSQL ([protocol](../spikes/PROTOCOL.md)) | 60 min | — | kamal999A | 14/11, **done** |
| P02 | Stack B spike (Flutter, Spring Boot, MariaDB) and Stack C spike (Vue, Kotlin, FastAPI, MongoDB), same protocol | 60 min each | — | AlecBeausoleil, FranciscooGarciaa | 15/11 |
| P03 | Lock the matrix criteria, the weights and what each weight means | 0.5 d | — | All | 15/11 |
| P04 | Team survey: each of the 12 technologies, "never used", "tried" or "shipped" | 0.1 d | — | All | 15/11 |
| P05 | `spikes/DISTANCE.md`: compare the 3 stack runs (#5) | 0.5 d | P01, P02 | vickyg-cmd | 15/11 |
| P06 | Individual decision matrices (#6 to #9) | 0.5 d | P01, P02, P03, P04 | each member | 15/11 |
| P07 | Meeting: compare the 4 matrices (#10) | 0.5 d | P06 | All | 16/11 |
| P08 | `decision/RECOMMENDATION.md` (#11) | 0.5 d | P07 | FranciscooGarciaa | 16/11 |
| P09 | 3 technology documents: front, back, persistence (ADRs, #21 to #23) | 0.5 d | P08 | kamal999A, AlecBeausoleil, FranciscooGarciaa | 16/11 |
| P10 | Feature selection agreed: each owner confirms their bundle and writes their weakness | 0.5 d | — | All | 15/11 (proposal written 14/11) |
| P11 | Choose 5 services and 10 Actions + REActions with a real use case | 0.5 d | — | All | 15/11 |
| P12 | One architectural question per member | 0.5 d | — | each member | 15/11 |
| P13 | Method and tools; planning exercises: moving WBS, MoSCoW, boards (#12, #13, #16 to #20) | 1 d | — | vickyg-cmd (method and tools), AlecBeausoleil, FranciscooGarciaa | 15/11 |
| P14 | This WBS and its critical path (#14, #15) | 1 d | P10, P11 | kamal999A | 14/11–16/11 |
| P15 | **Plan delivery** | — | P05, P09, P12, P13, P14 | All | 16/11 |

## Phase 2 — MVP (17/11 to 01/12)

What the MVP must show: a product deployable with Docker Compose, a workflow running end to end with a trigger, a condition and at least 2 reactions, CI on every contribution, the OpenAPI description, a first architecture document, an updated plan, and progress on at least 6 of our 16 feature points.

| Id | Task | Duration | Predecessors | Owner | Dates |
|---|---|---|---|---|---|
| **M01** | Server skeleton in the chosen stack: repo layout, `/ping` | 1 d | P15 | AlecBeausoleil | 17/11 |
| M02 | Database schema v1: users, subscriptions, workflows, nodes, runs | 1 d | P15 | vickyg-cmd | 17/11 |
| M03 | Web client skeleton: routing, 2 languages | 2 d | P15 | kamal999A | 17/11–18/11 |
| **M04** | Node interface, registry and `about.json`, first version (ENG-EXT) | 1 d | M01 | AlecBeausoleil | 18/11 |
| M05 | CI: lint, tests and build on every contribution | 1 d | M01 | vickyg-cmd | 18/11 |
| M06 | Register our app with the OAuth2 services and the OIDC provider | 1 d | P15 | FranciscooGarciaa | 17/11 |
| M07 | Docker Compose: server, database, web client | 1 d | M01, M02, M03 | vickyg-cmd | 19/11 |
| M08 | Local auth: register, confirm account, login | 2 d | M02 | FranciscooGarciaa | 18/11–19/11 |
| **M09** | Workflow model and save-time validation (structure, key paths) | 2 d | M02, M04 | AlecBeausoleil | 19/11–20/11 |
| M10 | Timer service: 1 Action | 1 d | M04 | kamal999A | 19/11 |
| M11 | Web pages: register, confirm, login | 1 d | M03, M08 | FranciscooGarciaa | 20/11 |
| M12 | Mobile client skeleton: server address setting, 2 languages | 2 d | P15 | vickyg-cmd | 20/11–23/11 |
| M13 | OAuth2 service subscription, tokens stored encrypted (SEC-CRYPTO) | 2 d | M06, M08 | FranciscooGarciaa | 23/11–24/11 |
| **M14** | Workflow API: create, list, enable, disable | 1 d | M08, M09 | AlecBeausoleil | 23/11 |
| M15 | Hook scheduler, with already-seen events skipped | 2 d | M02, M04 | kamal999A | 20/11–23/11 |
| **M16** | Engine: linear chain, condition, key-path substitution | 2 d | M09 | AlecBeausoleil | 24/11–25/11 |
| M17 | Service 1: 2 REActions for the MVP workflow | 2 d | M04, M13 | vickyg-cmd | 25/11–26/11 |
| M18 | Web workflow builder, first version | 2 d | M03, M04, M14 | kamal999A | 24/11–25/11 |
| M19 | Web page: list workflows, enable and disable | 1 d | M03, M14 | kamal999A | 26/11 |
| M21 | Run records (base of SYS-OBS) | 1 d | M16 | vickyg-cmd | 27/11 |
| M22 | Retries with growing delays (ENG-RETRY) | 1 d | M16 | kamal999A | 27/11 |
| M23 | Web page: subscribe to services | 1 d | M04, M11, M13 | FranciscooGarciaa | 25/11 |
| M24 | `.env.example`, secret scan (SYS-SECRETS), dependency scan in CI (SEC-DEPS) | 1 d | M05, M07 | AlecBeausoleil | 26/11 |
| M25 | `/health`: database and login provider (SYS-HEALTH) | 1 d | M07 | vickyg-cmd | 24/11 |
| M26 | OpenAPI description, browsable UI, contract test | 1 d | M08, M14 | FranciscooGarciaa | 26/11 |
| M27 | Core architecture documentation v1 | 1 d | M16 | AlecBeausoleil | 27/11 |
| **M28** | MVP workflow end to end: trigger, condition, 2 reactions | 1 d | M10, M15 to M19, M21 to M27 | All | 30/11 |
| **M29** | Updated plan and analysis of changes | 0.5 d | M28 | kamal999A | 01/12 |
| **M30** | **MVP delivery** | 0.5 d | M29 | All | 01/12 |

Feature points with progress at the MVP: ENG-EXT (M04), ENG-RETRY (M22), SYS-HEALTH (M25), SYS-SECRETS and SEC-DEPS (M24) = 7 points, plus a first part of SEC-CRYPTO (M13) and SYS-OBS (M21).

## Phase 3 — Final (02/12 to 05/01)

| Id | Task | Duration | Predecessors | Owner | Dates |
|---|---|---|---|---|---|
| F01 | Service 2 (OAuth2), complete | 3 d | M30 | kamal999A | 02/12–04/12 |
| F02 | Service 3 (OAuth2), complete | 3 d | M30 | vickyg-cmd | 02/12–04/12 |
| F03 | Service 4 (OAuth2), complete | 3 d | M30 | FranciscooGarciaa | 02/12–04/12 |
| F04 | Timer service and Service 1 complete: 10 Actions + REActions in total | 3 d | M30 | AlecBeausoleil | 02/12–04/12 |
| F05 | OIDC login on web and mobile | 2 d | M30 | FranciscooGarciaa | 07/12–08/12 |
| F06 | ENG-ADMIN: roles, administration area, disable users and services, audit | 5 d | M30 | kamal999A | 07/12–11/12 |
| F07 | ENG-RETRY: idempotent REActions, dead letter store, replay | 3 d | F06 | kamal999A | 14/12–16/12 |
| F08 | SYS-OBS: metrics endpoint, provisioned dashboard, web views | 5 d | M30 | vickyg-cmd | 07/12–11/12 |
| F09 | SYS-HEALTH complete: hook runner check, 1 second bound | 1 d | M30 | vickyg-cmd | 14/12 |
| F10 | Mobile: run history | 2 d | F08, F26 | vickyg-cmd | 15/12–16/12 |
| F11 | SEC-CRYPTO complete: key rotation, tamper detection, evidence note | 3 d | M30 | FranciscooGarciaa | 09/12–11/12 |
| F12 | SEC-GDPR: data inventory, export, account deletion, retention, evidence note | 5 d | F11 | FranciscooGarciaa | 14/12–18/12 |
| F13 | ENG-EXT complete: HOWTOCONTRIBUTE procedure, rehearsed | 2 d | M30 | AlecBeausoleil | 09/12–10/12 |
| F14 | SYS-SECRETS and SEC-DEPS complete: history scan, threshold, evidence note | 2 d | M30 | AlecBeausoleil | 11/12–14/12 |
| F15 | Builder: data mapping between nodes | 2 d | M30 | kamal999A | 17/12–18/12 |
| F16 | Workflow with 4 reactions, meaningful use case | 2 d | F01, F02, F03, F04 | AlecBeausoleil | 15/12–16/12 |
| F17 | Full OpenAPI contract tests | 2 d | M30 | FranciscooGarciaa | 21/12–22/12 |
| F18 | CI deploys the product without manual steps, Compose builds the Android app | 2 d | M30 | vickyg-cmd | 17/12–18/12 |
| F19 | WCAG AA audit and fixes: web client | 2 d | F06, F15 | kamal999A | 21/12–22/12 |
| F20 | WCAG AA audit and fixes: mobile client | 2 d | F10 | vickyg-cmd | 21/12–22/12 |
| F21 | README, workflow model, failure semantics, persistence model | 3 d | M30 | AlecBeausoleil | 17/12–21/12 |
| F22 | Features document: where each acceptance criterion is observed | 1 d | F05, F07, F09, F12, F13, F14, F16 to F21 | All | 23/12 |
| F23 | Final plan, post-mortem, presentation, fallback recording | 2 d | F22 | All | 28/12–29/12 |
| F24 | Rehearsal of the defense | 1 d | F23 | All | 30/12 |
| F25 | **Final delivery** | 1 d | F24 | All | 04/01 (due 05/01) |
| F26 | Mobile: login, workflow list, enable and disable | 2 d | M30 | AlecBeausoleil | 07/12–08/12 |

## Load per person

| Owner | MVP: own tasks / days available | Final: own tasks / days available | Frontend work | Backend work |
|---|---|---|---|---|
| kamal999A | 9.5 / 9.5 | 15 / 15 | web skeleton, builder, workflow list, admin area, accessibility | timer, hooks, retries, Service 2 |
| vickyg-cmd | 9 / 9.5 | 15 / 15 | mobile skeleton, run history, accessibility, SYS-OBS views | schema, CI, Compose, `/health`, run records, Service 3 |
| FranciscooGarciaa | 8 / 9.5 | 15 / 15 | auth pages, subscribe page, OIDC login, GDPR pages | auth, OAuth2, encryption, OpenAPI, Service 4 |
| AlecBeausoleil | 9 / 9.5 | 14 / 15 | mobile login and workflow list, 4-reaction workflow | engine, node interface, workflow API, scans, docs |

Days available for own tasks: 17/11 to 27/11 plus half of 01/12 for the MVP, 02/12 to 22/12 for the Final. The other days are shared tasks that everyone does together (M28 to M30, F22 to F25). Every member has both frontend and backend work in the project.

The Final phase is almost fully booked: only AlecBeausoleil has one free day. If one estimate is wrong there, a feature has to be dropped at the MVP revision or the schedule moves.

## Critical path

**Method.** For every task, we computed its slack: how many working days it can slip before it moves the MVP (01/12) or the Final (05/01). A task waits for its predecessors, and also for its owner to finish their previous task, because one person cannot do two tasks at once. A task with 0 days of slack is critical.

**The longest chain** (bold in the MVP table) is the workflow engine, almost all owned by AlecBeausoleil:

**M01** server skeleton → **M04** node interface → **M09** workflow model → **M14** workflow API → **M16** engine → **M28** MVP workflow end to end → **M29** updated plan → **M30** MVP delivery

It runs from 17/11 to 01/12 with no slack. M14 comes before M16 because the web builder (M18) waits for the workflow API, and both tasks belong to the same person.

**What the slack shows**

| Phase | Tasks with 0 slack | Most slack |
|---|---|---|
| MVP (17/11 to 01/12) | 27 of 29 | 1 day: M23 and M26 (FranciscooGarciaa) |
| Final (02/12 to 05/01) | none | 2 days: all of AlecBeausoleil's tasks (F04, F13, F14, F16, F21, F26); 1 day for everyone else |

The MVP has no buffer: every member is fully booked until 27/11 and the whole team meets on 30/11. Any late task before the MVP moves the MVP.

## Answers

**Which task can slip by two days without moving the deadline?**
F21, README and technical documentation (AlecBeausoleil, 17/12 to 21/12), has 2 days of slack, like every other task of AlecBeausoleil in the Final phase. No task before the MVP can slip two days: the most is 1 day, for M23 and M26.

**Which task moves everything the moment it slips?**
M01, the server skeleton (17/11). It is the first task of the longest chain and has no slack. The node interface (M04), the CI (M05) and Docker Compose (M07) wait for it directly, and almost every other MVP task waits for them. If M01 takes one hour longer, the whole chain starts one hour later.

**Where do two tasks fight for the same person on the same day?**

| Day | Person | Tasks ready at the same time | What we did | Cost |
|---|---|---|---|---|
| 17/11 | vickyg-cmd | M02 database schema, M12 mobile skeleton | M02 first, because M07 and M08 wait for it | M12 starts 3 days after it could |
| 19/11 | kamal999A | M10 Timer service, M15 hook scheduler | M10 first, it takes one day | M15 starts one day later |
| 23/11 | AlecBeausoleil | M14 workflow API, M16 engine | M14 first, because the builder (M18) waits for it | M16 starts one day later, and it is on the critical path |

The last conflict is the most dangerous one: two critical tasks belong to the same person on the same day. Giving M14 or M16 to someone else would only help if that person had free days, and nobody does before the MVP. If the engine is late at the MVP checkpoint, this is the first thing to change.

## Compared with the moving WBS

The bootstrap asks us to compare this plan with [moving-wbs.md](moving-wbs.md), and warns that the second one "is always the one people get wrong".

| | Moving WBS | Project WBS |
|---|---|---|
| Tasks | 33, some of them waits | 70: 15 Plan, 29 MVP, 26 Final |
| Task size | half a day at most | 0.5 to 2 days before the MVP, up to 5 days after |
| People | one person, two friends on moving day | four owners, one task each at a time |
| How the critical path was found | from dependencies only, then a separate resource check | dependencies and people together |
| Margin | about 4 days out of 15: 11 days of work against 15 available | none before the MVP: 27 of 29 tasks have 0 days of slack |
| What drives the date | outside parties: buyers collecting items, paint drying | our own load: the engine chain and one person per task |

What we learn from the difference:

- **People, not dependencies, set our date.** The moving WBS found a critical path of 8.75 days, then its resource check showed 11 days of real work, because one person cannot do two things at once. We counted people from the start, which is why almost every MVP task is critical.
- **Our tasks are bigger, so our estimates are weaker.** The moving tasks are half a day at most, as the bootstrap asks. Ours go up to 5 days after the MVP, for parts none of us has built before, such as the workflow engine and its hooks. A 5-day task hides work we have not thought of yet. We split the Final tasks to half a day to two days when we re-plan at the MVP.
- **The move has a margin, our project does not.** The moving plan keeps 4 days for surprises. Ours has none before 01/12, so the first late task moves the MVP. This is the mistake the bootstrap warns about: a plan that only works if every estimate is right.
- **The uncertain parts are different.** For the move, it is strangers: buyers who may not come. For us, it is the parts none of us has built before (the engine, the hooks), the third-party services behind OAuth2 (task M06), and the mobile client, which was the hardest part of every stack spike ([DISTANCE.md](../spikes/DISTANCE.md)).
