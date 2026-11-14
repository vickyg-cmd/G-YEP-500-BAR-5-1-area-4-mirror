# Additional feature selection

Status: **proposed**, waiting for the agreement of the whole team. Date: 14/11/2026.

## Rule and total

The subject asks for `D ≥ 2 × M`, where D is the total difficulty of the selected features and M the number of members. We are 4, so we need at least 8 points.

We select **16 points**, double the minimum. A feature only counts when all its acceptance criteria can be observed, so the margin lets us lose one or two features and still pass. The selection can be revised once at the MVP (01/12), then it is frozen.

| Domain | Features | Points |
|---|---|---|
| Systems | SYS-OBS 3, SYS-HEALTH 1, SYS-BACKUP 2, SYS-SECRETS 1 | 7 |
| Security | SEC-CRYPTO 2, SEC-DEPS 1, SEC-GDPR 2 | 5 |
| Software engineering | ENG-RETRY 2, ENG-EXT 2 | 4 |
| **Total** | 9 features, 3 domains | **16** |

## Ownership

4 points per person, so the effort is spread fairly. The subject asks us to choose against our weaknesses, so each owner writes what they are weak at and what the feature will teach them.

| Bundle | Features | Points | Owner | Weakness and what I will learn |
|---|---|---|---|---|
| 1. Watching the product | SYS-OBS, SYS-HEALTH | 4 | _to confirm_ | _owner writes_ |
| 2. Never losing work | ENG-RETRY, SYS-BACKUP | 4 | _to confirm_ | _owner writes_ |
| 3. Protecting secrets | SEC-CRYPTO, SYS-SECRETS, SEC-DEPS | 4 | _to confirm_ | _owner writes_ |
| 4. Growing the product | ENG-EXT, SEC-GDPR | 4 | _to confirm_ | _owner writes_ |

## Each feature: the real need and why we take it

The customer quotes come from the catalogue. The real need is our own reading of the quote, as the subject asks.

### SYS-OBS — Observability (3)

- **Customer:** "I need to understand a workflow execution after it happened and see the product's behavior over time."
- **Real need:** after a workflow ran or failed, anyone can see what each step received and produced, and see trends: how much the product ran, which AREA fails most.
- **Why for us:** the common base already asks the mobile client to show what workflows did, so we have to record runs anyway. SYS-OBS makes that record the single source for history, metrics and web views.
- **Depends on:** the workflow engine, the database.

### SYS-HEALTH — Health checks (1)

- **Customer:** "Tell me which dependency is failing."
- **Real need:** when the product breaks, see in one request which part is down (database, login provider, hook runner) without reading logs.
- **Why for us:** the product runs as several containers with Docker Compose, so a failure can come from many places. The answer must stay under one second even when a part is unreachable.
- **Depends on:** Docker Compose, the database, the hooks.

### ENG-RETRY — Retries and idempotency (2)

- **Customer:** "Transient errors should recover without performing the same side effect four times."
- **Real need:** a short failure of a third-party service must neither lose a reaction nor make it happen twice (two emails, two messages).
- **Why for us:** every REAction calls a third-party API, and hooks run with nobody watching, so nobody retries by hand. Failed work goes to a dead letter store where it can be inspected and replayed.
- **Depends on:** the workflow engine, the database.

### SYS-BACKUP — Backup and restore (2)

- **Customer:** "Do not tell me you have backups; restore one."
- **Real need:** lost data can be brought back with one command, and we know the worst-case loss in advance.
- **Why for us:** users' workflows and service subscriptions exist only in our database.
- **Depends on:** the database choice (ADR 0003), Docker Compose. Tokens inside backups must stay protected, which links it to SEC-CRYPTO.

### SEC-CRYPTO — Encryption at rest (2)

- **Customer:** "Assume an attacker obtains the database. Limit what the dump reveals."
- **Real need:** a stolen database must not give access to users' accounts on other services.
- **Why for us:** the common base makes us store delegated OAuth2 credentials so hooks can run unattended. They are the most sensitive data we hold.
- **Depends on:** OAuth2 subscription to services, the database. The key itself is handled by SYS-SECRETS.

### SYS-SECRETS — Secrets management (1)

- **Customer:** "Prove secrets do not leak through source, images or logs."
- **Real need:** API keys and client secrets never appear in the repository, the images or the logs, and a fresh clone starts from an example file.
- **Why for us:** at least 5 services, half through OAuth2, means many client secrets shared by 4 people.
- **Depends on:** Docker Compose.

### SEC-DEPS — Dependency scanning (1)

- **Customer:** "Show that vulnerable dependencies become visible and actionable."
- **Real need:** we learn when a library we use has a known vulnerability, and a serious one blocks the contribution.
- **Why for us:** we have three codebases (server, web, mobile), each with its own dependencies, and the common base already requires CI on every contribution.
- **Depends on:** CI.

### ENG-EXT — Extensible connectors (2)

- **Customer:** "A new integration should not require rewriting the engine."
- **Real need:** adding a Service, Action or REAction touches only the new code and its registration.
- **Why for us:** 5 services and 10 Actions + REActions will be written by 4 people in parallel. A common interface keeps them from all editing the engine, and the service discovery endpoint the common base requires can be built from the same registry.
- **Depends on:** the workflow engine design, the service discovery endpoint.

### SEC-GDPR — Personal data compliance (2)

- **Customer:** "A user must be able to know what personal data we hold, export it and have it deleted without a developer."
- **Real need:** users control their own data alone: see it, download it, delete it.
- **Why for us:** we hold emails, passwords, third-party tokens, and run records that can copy content such as mail subjects.
- **Depends on:** authentication, SEC-CRYPTO (deleting an account revokes its tokens), SYS-OBS (retention of run records), SYS-BACKUP (what deletion means for backups).

## How the features support each other

- SYS-SECRETS keeps the encryption key used by SEC-CRYPTO.
- SEC-CRYPTO protects the tokens that SYS-BACKUP copies.
- SYS-OBS run records are the data SEC-GDPR must export and expire.
- ENG-EXT's registry feeds the service discovery endpoint of the common base.

SEC-CRYPTO, SEC-DEPS and SEC-GDPR each also need a security evidence note, following the provided template.

## Planned for the MVP (proposal)

The MVP asks for observable progress on at least a third of our points: 16 / 3, so at least 6 points.

| Feature | Points | Why early |
|---|---|---|
| SYS-SECRETS | 1 | needed as soon as the first OAuth2 service is configured |
| SEC-DEPS | 1 | added with the CI, which the MVP requires |
| SYS-HEALTH | 1 | small, built with the Docker Compose setup |
| ENG-EXT | 2 | the node interface must exist before services are written |
| ENG-RETRY | 2 | built into the engine while it is being written |
| **Total** | **7** | |

## Not selected

- **AI features:** AI-EVAL requires AI-NODE (5 points on one topic), and a real model adds a cost we cannot bound yet.
- **ENG-ASYNC, ENG-TEMPLATES, SYS-K8S, SEC-THREAT (3 each):** each adds a large new area on top of SYS-OBS. We keep one large feature for this selection and can revise at the MVP.
- **SEC-AUTH, SEC-SSRF, ENG-ADMIN, SYS-RELEASE:** kept as candidates if we add a feature at the MVP.
