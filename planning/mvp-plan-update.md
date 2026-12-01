# MVP plan update and analysis of changes

Issue #78. Owner: AlecBeausoleil. State on **30/11/2026 in the evening**.

The task by task comparison is in [project-wbs.md](project-wbs.md#mvp-plan-against-what-happened). This file explains the changes that matter, with the evidence that caused them.

## Summary

- We moved the OAuth2 work, account confirmation and the page to subscribe to services to the Final.
- The MVP uses one Todoist token instead of OAuth2.
- ENG-ADMIN is no longer selected: we keep 14 points.
- The Final is re-split into tasks of two days at most, with a balanced load. Its date is **03/01** (the first plan said 05/01), and we plan no holiday break.

## 1. The scope cut

| Moved to the Final | Why | What the MVP shows instead |
|---|---|---|
| OAuth2 subscription to a service, with encrypted tokens (M06, M13, part of SEC-CRYPTO) | it needs registered applications and encryption, and the workflow demo does not depend on it | one Todoist token (section 2) |
| Web page to subscribe to services (M23) | it has no use without the subscription | — |
| Account confirmation by e-mail (part of M08) | not needed to run a workflow | register, log in, log out |
| Second language in the web client (part of M03) | the texts are already in one file, so a language is a new file | one language on the web |
| Runs and handled events in the database | the other tables come first | kept in memory: a restart loses them |

If an event is handled and the server restarts, the server has forgotten it. "An event starts at most once" is therefore only true while the server keeps running.

## 2. The Todoist token shortcut

**Decision (checkpoint, #54).** For the MVP, the Todoist REActions use **one personal API token**, read from the environment. All workflows act on the same Todoist account.

**Why.** The OAuth2 subscription was not started, and the MVP needs a workflow with real REActions.

**What it costs.**

- A user cannot connect their own Todoist account.
- The token is a secret to protect. It stays in `.env`, which Git ignores (see [docs/secrets.md](../docs/secrets.md)).
- The log check has to be repeated with the token.

**How it ends.** The OAuth2 subscription in the Final replaces the token. A node already receives the owner of the workflow, so it can look up that user's own token.

## 3. Other changes

| Change | Evidence that caused it |
|---|---|
| No branch protection. A written team rule replaces it | we only have write access to the repository, and only an administrator can protect a branch |
| For part of the MVP, CI did not run, and reviewers ran lint, tests and build by hand. It passes on `main` since 01/12 | GitHub refused to start the jobs because of the billing of the organisation |
| The condition is not a node type: it is a field of the workflow | research 04: this shape cannot express a nested condition or a second one |
| Passwords have at least 15 characters instead of 8 | research 06: with 8, 2087 of the 10 000 most common passwords are accepted, with 15 only 1 |
| The second Todoist REAction closes a task. The proposal was to add a comment | the REActions written in #105 |
| New owners for the workflow API, the validation, the workflow list page and the architecture document | the vertical slices of 25/11 |

## 4. Method check

The checks announced in [method-and-tools.md](method-and-tools.md). Numbers read from GitHub for the pull requests from #80 on.

**Issues in Doing at the same time.** The limit is 1 per person. We cannot give the real maximum: we did not record the board over time. We saw it broken on 28/11: one member had 3 cards in Doing, and another had 2. **The limit did not hold.**

**Review waiting time.** For 26 pull requests with a review, from opening to the first review: **median 5.4 hours, average 11.9 hours, longest 57 hours**. 5 waited more than a day (#82, #88, #91, #95, #106). Our rule was to change the method if the average passed one day. It did not. But the limit of 4 pull requests in Review was passed: 6 were open on 28/11.

**Blocked issues.** We saw two: the choice of services (#52), waiting for the answers of the team, and CI (#58), waiting for the billing of the organisation. The second one could not be solved by the team. CI ran again on 01/12. We did not record how long each stayed blocked.

**The rule for `main`.** GitHub records no review on 5 merged pull requests: #87, #96, #97, #102 and #108. The content of #87 had been reviewed in #84 to #86. #108 was merged before its review: vickyg-cmd reviewed it afterwards and reported it in the team chat, not on GitHub. Nothing enforces the rule, so we have to check it ourselves before each merge.

**What we propose to change.** A card moves on the board when its pull request is opened or merged, by the author. Nobody merges a pull request without an approval shown on GitHub. Every blocked card gets the `blocked` label and a comment with the date.

## 5. Progress on our selected features

The MVP asks for visible progress on at least one third of our 16 points, so 6.

| Feature | Points | On `main` |
|---|---|---|
| ENG-EXT | 2 | node interface, registry, `about.json` |
| ENG-RETRY | 2 | bounded retries with growing delays |
| SYS-HEALTH | 1 | `/health` with the database state |
| SYS-SECRETS | 1 | secret scan, secret rules, a log check without the database |
| SYS-OBS | 3 | started: run records, kept in memory |
| SEC-DEPS | 1 | in review (#106) |
| SEC-CRYPTO | 2 | not started, moved to the Final |

ENG-EXT, ENG-RETRY, SYS-HEALTH and SYS-SECRETS show progress on `main`: **6 points**, without counting SYS-OBS. None of these features is complete yet.

## 6. Selection of additional features

This is the last time the selection can change.

**Changed: ENG-ADMIN (2 points) is dropped.** We keep 8 features and **14 points**, for a minimum of 8. [feature-selection.md](feature-selection.md) is updated.

- It was already the first feature to drop in our MoSCoW ([moscow-v2.md](moscow-v2.md)): it is built on top of SYS-OBS, ENG-RETRY and SEC-CRYPTO, which are not complete.
- It was 5 days of work for the Final.
- Its owner, kamal999A, agreed and moves that time to the second part of ENG-RETRY and to the web client.

Agreed on 30/11 by kamal999A, FranciscooGarciaa and AlecBeausoleil, a majority of the team.

The first bundle table of the feature selection gave 4 points to each member. kamal999A's bundle now has 2, so we gave kamal999A other tasks in the Final to keep the load even.

## 7. The Final

The Final tasks are re-split in [project-wbs.md](project-wbs.md#phase-3--final-0212-to-0301): **42 tasks, 64 days in total, none longer than 2 days**. The first plan had tasks of up to 5 days.

- The large tasks (services, SYS-OBS, SEC-CRYPTO, SEC-GDPR, ENG-RETRY, documentation) are split into parts that can each be reviewed and shown.
- ENG-ADMIN is removed.
- The data mapping of the web builder (FIN-20) goes from 2 days to 1: its owner reports that part of it is done in #115, not merged yet.
- One task is added: storing run records and handled events in PostgreSQL, which the MVP did not do.
- The load is balanced: kamal999A 15 days, vickyg-cmd 16 days, FranciscooGarciaa 16 days, AlecBeausoleil 17 days. There are 23 working days from 02/12 to 01/01, so each member keeps days free for the work left from the MVP and for surprises.
- In the first week (02/12 to 04/12, 3 working days), nobody has more than 3 days of tasks due.

| Task that changed owner | From | To |
|---|---|---|
| Account confirmation (FIN-17) | FranciscooGarciaa | kamal999A |
| Page to subscribe to services (FIN-12) | FranciscooGarciaa | AlecBeausoleil |
| SYS-HEALTH complete (FIN-05) | vickyg-cmd | AlecBeausoleil |

**The main risk** is that the work left from the MVP lands on the first week, which is already full. The three other services and the OAuth2 subscription start in that week.
