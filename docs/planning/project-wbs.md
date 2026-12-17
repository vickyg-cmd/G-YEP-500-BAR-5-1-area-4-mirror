# Project WBS

Status: **proposed**, waiting for the agreement of the whole team. Date: 14/11/2026.

Milestones: Plan **16/11**, MVP **01/12**, Final **03/01** (the first version of this plan said 05/01). Updated on 30/11 for the MVP (#78).

## How to read it

- **Duration:** working days (Monday to Friday). These are our estimates, not measurements. At the MVP we compare them with what really happened, as the subject asks for an updated plan.
- **Predecessors:** tasks that must be finished before this one can start.
- **Owner:** from 17/11, each member owns the tasks of their feature bundle in [feature-selection.md](feature-selection.md): bundle 1 vickyg-cmd, bundle 2 FranciscooGarciaa, bundle 3 kamal999A, bundle 4 AlecBeausoleil. This split is proposed by kamal999A: each owner confirms it or swaps in task P10.
  From 05/12, for the Final, the assignee of the GitHub issue is the owner, whatever the bundle says (see [Phase 3](#phase-3--final-0212-to-0301)).
- **Dates:** each task starts as soon as its predecessors are finished and its owner is free.
- Until the MVP, tasks are small and precise. After the MVP they are larger, because we re-plan them at the MVP with real numbers.

## Assumptions to confirm as a team

1. We plan the work on working days. Weekends are overtime when needed. Until the MVP we planned them as buffer, and we worked the weekend of 28–29/11.
2. **Holidays:** we plan no break. The first version of this plan stopped work from 24 to 27/12 and from 31/12 to 03/01.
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

## MVP: plan against what happened

State on 30/11 in the evening, with the issues closed on 01/12 added. "Merged" is the day the issue was closed by its merged pull request (French time). We did not record the time spent, so this compares dates, not effort. The changes are explained in [mvp-plan-update.md](mvp-plan-update.md).

| Id | Estimate | Planned | Issues | Merged | What changed |
|---|---|---|---|---|---|
| M01 | 1 d | 17/11 | #55 | 27/11 | — |
| M02 | 1 d | 17/11 | #56 | 30/11 | only the connection, the migration tool and the `users` table. Storing users, sessions and workflows is in #112, not merged yet |
| M03 | 2 d | 17/11–18/11 | #57 | 28/11 | one language. The second one moves to the Final |
| M04 | 1 d | 18/11 | #61 | 28/11 | — |
| M05 | 1 d | 18/11 | #58 | 01/12 | for part of the MVP, no job could start (GitHub billing of the organisation). It passes on `main` since 01/12 |
| M06 | 1 d | 17/11 | — | — | moved to the Final (OAuth2) |
| M07 | 1 d | 19/11 | #59 | 01/12 | — |
| M08 | 2 d | 18/11–19/11 | #60 | 27/11 | without account confirmation, moved to the Final |
| M09 | 2 d | 19/11–20/11 | #63 | 27/11 | owner changed to FranciscooGarciaa |
| M10 | 1 d | 19/11 | #62 | 29/11 | done together with M15 |
| M11 | 1 d | 20/11 | #72 | 29/11 | without the confirmation page |
| M12 | 2 d | 20/11–23/11 | #75 | 30/11 | server address, login and list |
| M13 | 2 d | 23/11–24/11 | — | — | moved to the Final. The MVP uses one Todoist token from the environment |
| M14 | 1 d | 23/11 | #65 | 27/11 | owner changed to FranciscooGarciaa |
| M15 | 2 d | 20/11–23/11 | #62 | 29/11 | handled events are still kept in memory |
| M16 | 2 d | 24/11–25/11 | #64 | 28/11 | — |
| M17 | 2 d | 25/11–26/11 | #66 | 01/12 | — |
| M18 | 2 d | 24/11–25/11 | #73 | 30/11 | — |
| M19 | 1 d | 26/11 | #74 | 29/11 | owner changed to FranciscooGarciaa |
| M21 | 1 d | 27/11 | #67 | 29/11 | records are still kept in memory |
| M22 | 1 d | 27/11 | #69 | 30/11 | — |
| M23 | 1 d | 25/11 | — | — | moved to the Final |
| M24 | 1 d | 26/11 | #70, #71 | not merged yet | split in two: secrets (AlecBeausoleil, first part merged) and dependency scan (vickyg-cmd) |
| M25 | 1 d | 24/11 | #68 | 29/11 | checks the database only: there is no login provider yet |
| M26 | 1 d | 26/11 | #76 | 27/11 | — |
| M27 | 1 d | 27/11 | #77 | 30/11 | owner changed to kamal999A |
| M28 | 1 d | 30/11 | #79 | not merged yet | — |
| M29 | 0.5 d | 01/12 | #78 | 30/11 | owner changed to AlecBeausoleil |
| M30 | 0.5 d | 01/12 | — | — | the delivery |

## Phase 3 — Final (02/12 to 03/01)

Re-planned on 30/11. Every task lasts between half a day and two days. ENG-ADMIN is no longer selected. The "Task" ids are the ones of the GitHub issues, and "Before" ids of the first version are kept where a task comes from one (a letter marks a part of a split task). These dates are estimates.

**Owners updated on 05/12.** The GitHub issues and their assignees decide who owns a task. The "Issue" column names the issue. A task marked "—" has no issue yet: its owner is TODO until someone creates the issue and takes it. Durations, predecessors and due dates are those of 30/11: we did not compute them again for the new owners.

| Task | Was | Description | Duration | Predecessors | Owner | Issue | Due |
|---|---|---|---|---|---|---|---|
| FIN-01 | M06 | Register the OAuth2 apps and the OIDC provider | 1 d | PM-01 | TODO | — | 02/12 |
| FIN-31 | new | Store run records and handled events in PostgreSQL | 1 d | MVP-13, MVP-08 | TODO | — | 02/12 |
| FIN-14a | F02a | Service 3: Actions | 1.5 d | PM-01, MVP-07 | FranciscooGarciaa | #131 | 03/12 |
| FIN-16a | F04a | Service 1 complete | 1.5 d | MVP-12 | TODO | — | 03/12 |
| FIN-06 | F14 | SYS-SECRETS complete: history scan and logs | 1 d | MVP-16 | kamal999A | #137 | 04/12 |
| FIN-11 | M13 | OAuth2 subscription, with tokens ready to be encrypted (FIN-09a) | 2 d | FIN-01, MVP-06 | vickyg-cmd | #123 | 04/12 |
| FIN-13a | F01a | Service 2: Actions | 1.5 d | PM-01, MVP-07 | vickyg-cmd | #124 | 04/12 |
| FIN-14b | F02b | Service 3: REActions and a real run | 1.5 d | FIN-14a | FranciscooGarciaa | #131 | 04/12 |
| FIN-07 | F14 | SEC-DEPS complete: report, accepted findings and evidence note | 1 d | MVP-17 | vickyg-cmd | #136 | 07/12 |
| FIN-13b | F01b | Service 2: REActions and a real run | 1.5 d | FIN-13a | vickyg-cmd | #125 | 07/12 |
| FIN-05 | F09 | SYS-HEALTH complete: login providers and hook runner | 1 d | MVP-14 | kamal999A | #127 | 08/12 |
| FIN-08a | F08a | SYS-OBS: metrics endpoint | 1.5 d | MVP-13, FIN-31 | vickyg-cmd | #126 | 08/12 |
| FIN-15a | F03a | Service 4: Actions | 1.5 d | PM-01, MVP-07 | AlecBeausoleil | #134 | 08/12 |
| FIN-08b | F08b | SYS-OBS: dashboard that comes up with the stack | 1.5 d | FIN-08a | vickyg-cmd | #126 | 09/12 |
| FIN-12 | M23 | Web: subscribe to services | 1 d | FIN-11, MVP-07 | vickyg-cmd | #123 | 09/12 |
| FIN-15b | F03b | Service 4: REActions and a real run | 1.5 d | FIN-15a | AlecBeausoleil | #134 | 09/12 |
| FIN-17 | M08 | Account confirmation and the rest of local authentication | 2 d | MVP-06 | TODO | — | 09/12 |
| FIN-02a | F07a | ENG-RETRY: protect a REAction against duplicates while retrying | 1.5 d | MVP-15, FIN-31 | kamal999A | #142 | 11/12 |
| FIN-03 | F13 | ENG-EXT complete: HOWTOCONTRIBUTE and a node added live | 2 d | MVP-07 | AlecBeausoleil | #135 | 11/12 |
| FIN-08c | F08c | SYS-OBS: web views of runs and failures | 2 d | FIN-08a | TODO | — | 11/12 |
| FIN-18 | F05 | OIDC login on web and mobile | 2 d | FIN-01, MVP-06 | TODO | — | 11/12 |
| FIN-02b | F07b | ENG-RETRY: dead letter store and replay from the web client | 1.5 d | FIN-02a | kamal999A | #142 | 14/12 |
| FIN-16b | F04b | Timer complete and the count of services and components | 1.5 d | FIN-16a, FIN-13b, FIN-14b, FIN-15b | TODO | — | 14/12 |
| FIN-09a | F11a | SEC-CRYPTO: encrypt third-party tokens at rest | 1.5 d | FIN-11 | AlecBeausoleil | #132 | 15/12 |
| FIN-19 | F26, F10 | Mobile: enable and disable workflows, and run history | 2 d | MVP-21 | AlecBeausoleil | #138 | 15/12 |
| FIN-09b | F11b | SEC-CRYPTO: key rotation, tamper detection and evidence note | 1.5 d | FIN-09a | AlecBeausoleil | #132 | 16/12 |
| FIN-21 | — | Both clients usable in two languages | 2 d | MVP-03, MVP-21 | AlecBeausoleil (web), vickyg-cmd (mobile) | #128, #143 | 16/12 |
| FIN-22 | F16 | Meaningful workflow with four reactions | 2 d | FIN-16b | TODO | — | 16/12 |
| FIN-23 | F17 | Full OpenAPI contract tests | 2 d | MVP-22 | TODO | — | 17/12 |
| FIN-27a | F21a | README: set-up, operation and public API | 1 d | MVP-23 | TODO | — | 17/12 |
| FIN-10a | F12a | SEC-GDPR: data inventory and retention | 1.5 d | FIN-09b | FranciscooGarciaa | #133 | 18/12 |
| FIN-20 | F15 | Web builder: data mapping between nodes | 1 d | MVP-19 | TODO | — | 18/12 |
| FIN-27b | F21b | HOWTOCONTRIBUTE: add a service, an Action, a REAction and a node | 1 d | FIN-03 | AlecBeausoleil | #135 | 18/12 |
| FIN-10b | F12b | SEC-GDPR: export my data from the web client | 1.5 d | FIN-10a | FranciscooGarciaa | #133 | 21/12 |
| FIN-24 | F18 | CI deploys without manual steps and Compose builds the Android app | 2 d | MVP-04, MVP-05 | TODO | — | 21/12 |
| FIN-27c | F21c | Technical documentation of the model, failures and persistence | 1 d | MVP-23 | TODO | — | 21/12 |
| FIN-25 | F19 | WCAG AA audit and fixes: web client | 2 d | FIN-20 | AlecBeausoleil | #139 | 22/12 |
| FIN-10c | F12c | SEC-GDPR: account deletion and evidence note | 2 d | FIN-10a | FranciscooGarciaa | #133 | 23/12 |
| FIN-26 | F20 | WCAG AA audit and fixes: mobile client | 2 d | FIN-19 | AlecBeausoleil | #139 | 23/12 |
| FIN-28 | F22 | Features document: where each acceptance criterion can be observed | 1 d | FIN-27a, FIN-27b, FIN-27c | TODO | — | 23/12 |
| FIN-29 | F23 | Final plan, post-mortem, presentation and fallback recording | 2 d | FIN-28 | TODO | — | 29/12 |
| FIN-30 | F24 | Final check and demo run-through | 1 d | FIN-29 | TODO | — | 30/12 |
| — | F25 | **Final delivery** | — | all of the above | All | — | 03/01 |

Issues with no task in the re-plan of 30/11, not estimated:

| Issue | Description | Owner |
|---|---|---|
| #129 | Web: visual polish and consistency pass | FranciscooGarciaa |
| #130 | Mobile: visual polish and consistency pass | vickyg-cmd |

## Load per person

| Owner | MVP: own tasks / days available | Final: own tasks / days available | Frontend work | Backend work |
|---|---|---|---|---|
| kamal999A | 9.5 / 9.5 | 15 / 15 | web skeleton, builder, workflow list, accessibility | timer, hooks, retries, Service 2 |
| vickyg-cmd | 9 / 9.5 | 15 / 15 | mobile skeleton, run history, accessibility, SYS-OBS views | schema, CI, Compose, `/health`, run records, Service 3 |
| FranciscooGarciaa | 8 / 9.5 | 15 / 15 | auth pages, subscribe page, OIDC login, GDPR pages | auth, OAuth2, encryption, OpenAPI, Service 4 |
| AlecBeausoleil | 9 / 9.5 | 14 / 15 | mobile login and workflow list, 4-reaction workflow | engine, node interface, workflow API, scans, docs |

Days available for own tasks: 17/11 to 27/11 plus half of 01/12 for the MVP, 02/12 to 22/12 for the Final. The other days are shared tasks that everyone does together (M28 to M30, F22 to F25). Every member has both frontend and backend work in the project.

**Final load after the re-plan of 30/11** (the Final column of the table above is the first plan). There are 23 working days from 02/12 to 01/01. Work left over from the MVP comes on top of these numbers.

| Owner | Final tasks | Working days | Booked | Due from 02/12 to 04/12 (3 days) |
|---|---|---|---|---|
| kamal999A | 15 d | 23 | 65 % | 2.5 d |
| vickyg-cmd | 16 d | 23 | 70 % | 3 d |
| FranciscooGarciaa | 16 d | 23 | 70 % | 3 d |
| AlecBeausoleil | 17 d | 23 | 74 % | 2.5 d |

**Final load with the owners of the issues (05/12, revised 11/12).** This replaces the table above for who does what. It counts the whole duration of each Phase 3 task that has an issue, finished or not. #129 and #130 have no estimate and are not counted. On 11/12, FIN-06 (SYS-SECRETS, #137) moved from AlecBeausoleil to kamal999A and FIN-07 (SEC-DEPS, #136) moved from AlecBeausoleil to vickyg-cmd, to balance feature points at 4-4-4-2.

| Owner | Final tasks with an issue | Booked (of 23 working days) | Feature points |
|---|---|---|---|
| kamal999A | 5 d | 22 % | 4 (ENG-RETRY + SYS-HEALTH + SYS-SECRETS) |
| vickyg-cmd | 11 d | 48 % | 4 (SYS-OBS + SEC-DEPS) |
| FranciscooGarciaa | 8 d | 35 % | 2 (SEC-GDPR) |
| AlecBeausoleil | 16 d | 70 % | 4 (SEC-CRYPTO + ENG-EXT) |
| TODO (no issue yet) | 24 d | — | — |

## Critical path

This analysis is the one of the first plan (14/11). We did not compute the slack again for the new Final dates. What happened to the MVP chain is in [mvp-plan-update.md](mvp-plan-update.md).

**Method.** For every task, we computed its slack: how many working days it can slip before it moves the MVP (01/12) or the Final (05/01 in that first plan, now 03/01). A task waits for its predecessors, and also for its owner to finish their previous task, because one person cannot do two tasks at once. A task with 0 days of slack is critical.

**The longest chain** (bold in the MVP table) is the workflow engine, almost all owned by AlecBeausoleil:

**M01** server skeleton → **M04** node interface → **M09** workflow model → **M14** workflow API → **M16** engine → **M28** MVP workflow end to end → **M29** updated plan → **M30** MVP delivery

It runs from 17/11 to 01/12 with no slack. M14 comes before M16 because the web builder (M18) waits for the workflow API, and both tasks belong to the same person.

**What the slack shows**

| Phase | Tasks with 0 slack | Most slack |
|---|---|---|
| MVP (17/11 to 01/12) | 27 of 29 | 1 day: M23 and M26 (FranciscooGarciaa) |
| Final (02/12 to 05/01, dates of the first plan) | none | 2 days: all of AlecBeausoleil's tasks (F04, F13, F14, F16, F21, F26); 1 day for everyone else |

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
