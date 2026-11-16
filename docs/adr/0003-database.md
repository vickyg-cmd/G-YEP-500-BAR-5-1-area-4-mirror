# ADR 0003 — Database: PostgreSQL

Issue #23. Date: 16/11/2026. Owner: FranciscooGarciaa. Status: **accepted** on 16/11, follows [`decision/RECOMMENDATION.md`](../../decision/RECOMMENDATION.md).

## Context

AREA stores:

- users, with their login data
- each user's subscriptions to services, with their OAuth2 tokens
- workflows, each made of nodes (one trigger, conditions, reactions) linked together
- run records: what each workflow did, when, and whether it failed
- the events a hook has already handled, so it does not handle them twice

This data is linked: a node belongs to a workflow, a workflow to a user, a run to a workflow. Several features we selected depend on how the database keeps it:

- **SEC-GDPR:** deleting a user must delete everything that belongs to them.
- **SEC-CRYPTO:** tokens must not be readable in a copy of the database.
- **ENG-RETRY** and kamal999A's architecture question: a reaction must not run twice. One option is a table where the database itself refuses the same event a second time.
- **SYS-OBS:** run records are counted and grouped (failure rate, most failing AREA).

We tested three databases, one in each spike, with the same tests (save, list, bad input, restart).

## Options

| | PostgreSQL (Stack A) | MariaDB (Stack B) | MongoDB (Stack C) |
|---|---|---|---|
| Data survives a restart | yes | yes, also after restarting the database container | yes, also after restarting the database container |
| Schema checked by the database | yes | yes | **no**: any document is accepted, only our code checks it |
| Links between data (a node belongs to a workflow) | foreign keys | foreign keys | not checked |
| Deleting a user and everything they own | `ON DELETE CASCADE` | `ON DELETE CASCADE` | our code, collection by collection |
| Refusing the same event twice | unique constraint | unique constraint | unique index |
| Counting and grouping runs | SQL | SQL | aggregation pipeline |
| Saving a workflow and its nodes together | transaction | transaction | transaction possible, not tested in the spike |
| Vulnerabilities found by Trivy | 0 | 4 in the Java driver (3 MEDIUM, 1 LOW) | 0 |
| Image size | not measured | 334 MB | 1.27 GB |
| Library tested in the spike | TypeORM | Spring Data JPA | `pymongo` async |

## Decision

**PostgreSQL**, through TypeORM, the integration NestJS documents.

1. Our data is relational, and PostgreSQL checks it for us: a node cannot point to a workflow that does not exist, and a malformed workflow is refused even if our code has a bug. In my Stack C spike, MongoDB accepted anything, and all the checks were in the server.
2. SEC-GDPR deletion is safer with foreign keys and `ON DELETE CASCADE`: forgetting one table cannot happen silently.
3. A unique constraint on (service, workflow, event id) is the simplest way to make a hook skip an event it has already seen, one of the options of kamal999A's architecture question.
4. It comes with the recommended stack, and its spike found no vulnerability.

MariaDB has the same strengths for points 1 to 3. We do not take it because it comes with Stack B, and its Java driver had 4 known vulnerabilities.

## Consequences

What we must do, from the spike limits:

- **Migrations** from the first schema (M02), instead of `synchronize: true`, which builds the tables from the code and can lose data.
- **A limited database user** for the server, not the administrator. Stacks B and C connected as `root`.
- **A separate test database** (M05). In the Stack A spike, test AREAs appeared in the web page.
- **Errors that hide the database address.** In my Stack C spike, a database failure printed the full error with the address in the log.

What this decision does not settle:

- **How tokens are encrypted** (SEC-CRYPTO): in the server, with `pgcrypto` in the database, or with a key manager. That is my architecture question, answered during M13 by copying the database and searching it for a token.
- **How long run records are kept** (SEC-GDPR and SYS-OBS), decided with vickyg-cmd.
- **What deletion means for backups**, to document in the SEC-GDPR evidence note.

Cost we accept: every schema change needs a migration, which is slower to start with than MongoDB, where any document is accepted.
