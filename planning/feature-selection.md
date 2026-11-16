# Additional feature selection

Status: **proposed**, waiting for the agreement of the whole team. Date: 14/11/2026.

## Rule and total

The subject asks for `D ≥ 2 × M`, where D is the total difficulty of the selected features and M the number of members. We are 4, so we need at least 8 points.

We select **16 points**, double the minimum. A feature only counts when all its acceptance criteria can be observed, so the margin lets us lose one or two features and still pass. The selection can be revised once at the MVP (01/12), then it is frozen.

| Domain | Features | Points |
|---|---|---|
| Software engineering | ENG-ADMIN 2, ENG-RETRY 2, ENG-EXT 2 | 6 |
| Systems | SYS-OBS 3, SYS-HEALTH 1, SYS-SECRETS 1 | 5 |
| Security | SEC-GDPR 2, SEC-CRYPTO 2, SEC-DEPS 1 | 5 |
| **Total** | 9 features, 3 domains | **16** |

## Ownership

4 points per person, so the effort is spread fairly. Every member works on both the clients and the server, so each bundle has a frontend part and a backend part. The subject asks us to choose against our weaknesses, so each owner writes what they are weak at and what the bundle will teach them.

The owners of bundles 1, 2 and 4 are proposed by kamal999A, matching the issues each member already owns: the boards (#18 to #20) for vickyg-cmd, the database ADR (#23) for FranciscooGarciaa, the framework ADR (#22) for AlecBeausoleil. Each of them confirms or swaps.

| Bundle | Features | Points | Frontend part | Backend part | Owner | Weakness and what I will learn |
|---|---|---|---|---|---|---|
| 1. Watching the product | SYS-OBS, SYS-HEALTH | 4 | web views of runs, failure rate, most failing AREA | run records, metrics, `/health` | vickyg-cmd _(to confirm)_ | _owner writes_ |
| 2. Users' data | SEC-GDPR, SEC-CRYPTO | 4 | "export my data" and "delete my account" in the web client | token encryption, full deletion, token revocation | FranciscooGarciaa | I am a beginner in security: I have never encrypted data or handled OAuth2 tokens. My Stack C spike showed how easily data leaks: the database accepted any document, the server connected as the database root user, the password was written twice in `.env`, and an error printed the database address in the logs. I want to learn how to keep a stolen database useless (encrypted tokens, a key kept outside the database) and how to delete a user completely, including their access at the other services. The export and delete pages keep me on the web side, on top of a server part I have never built. |
| 3. Running the product | ENG-ADMIN, ENG-RETRY | 4 | web administration area, failed runs with a replay action | roles, audit, retries, dead letter store | kamal999A | I am a frontend developer and have never built server-side reliability. In my Go spike, saving 1000 AREAs at the same time without a lock kept only 762 to 978. I want to learn how a server retries failed work without losing it or doing it twice. The administration area keeps me on the web side I know, but on top of a server part I have never built: roles, audit and replaying failed runs. |
| 4. Growing the product | ENG-EXT, SYS-SECRETS, SEC-DEPS | 4 | web and mobile show the server catalogue, nothing hard-coded | common node interface, secrets, dependency scanning | AlecBeausoleil | I have used secrets and `.env` files before, but only on small projects. This bundle goes further: a stack of several containers, 4 people sharing client secrets, and a scan of the whole git history. In my Stack B spike, Trivy found 4 vulnerabilities in the MariaDB driver that Spring Boot pins, which I had not seen coming, and my first server scan failed because Maven Central blocked my IP after too many requests. I want to learn how to keep secrets out of the repository, the images and the logs, how to scan dependencies on every contribution and block serious findings, and how to design one node interface so that adding a service does not touch the engine. The catalogue shown by web and mobile keeps me on the client side as well. |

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

### SEC-GDPR — Personal data compliance (2)

- **Customer:** "A user must be able to know what personal data we hold, export it and have it deleted without a developer."
- **Real need:** users control their own data alone: see it, download it, delete it.
- **Why for us:** we hold emails, passwords, third-party tokens, and run records that can copy content such as mail subjects.
- **Depends on:** authentication, SEC-CRYPTO (deleting an account revokes its tokens), SYS-OBS (retention of run records). We also have to document what deletion means for database backups.

### SEC-CRYPTO — Encryption at rest (2)

- **Customer:** "Assume an attacker obtains the database. Limit what the dump reveals."
- **Real need:** a stolen database must not give access to users' accounts on other services.
- **Why for us:** the common base makes us store delegated OAuth2 credentials so hooks can run unattended. They are the most sensitive data we hold.
- **Depends on:** OAuth2 subscription to services, the database. The key itself is handled by SYS-SECRETS.

### ENG-ADMIN — Administration area (2)

- **Customer:** "Support must administer the product without opening the database or stealing user credentials."
- **Real need:** support can stop a problem (disable a user, disable a broken service) and look at a user's AREA from the product itself, without database access and without seeing third-party tokens.
- **Why for us:** hooks run unattended for every user, so one broken service or abusive account affects everyone. Without an administration area, our only tool would be the database.
- **Depends on:** authentication with roles, SEC-CRYPTO (tokens stay hidden), SYS-OBS (the area links to run records instead of copying them), ENG-RETRY (failed runs to replay).

### ENG-RETRY — Retries and idempotency (2)

- **Customer:** "Transient errors should recover without performing the same side effect four times."
- **Real need:** a short failure of a third-party service must neither lose a reaction nor make it happen twice (two emails, two messages).
- **Why for us:** every REAction calls a third-party API, and hooks run with nobody watching, so nobody retries by hand. Failed work goes to a dead letter store where it can be inspected and replayed.
- **Depends on:** the workflow engine, the database.

### ENG-EXT — Extensible connectors (2)

- **Customer:** "A new integration should not require rewriting the engine."
- **Real need:** adding a Service, Action or REAction touches only the new code and its registration.
- **Why for us:** 5 services and 10 Actions + REActions will be written by 4 people in parallel. A common interface keeps them from all editing the engine, and the service discovery endpoint the common base requires can be built from the same registry, so both clients show new nodes without a code change.
- **Depends on:** the workflow engine design, the service discovery endpoint.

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

## How the features support each other

- SYS-SECRETS keeps the encryption key used by SEC-CRYPTO.
- SEC-CRYPTO keeps tokens hidden from administrators in ENG-ADMIN.
- ENG-ADMIN links to SYS-OBS run records and replays ENG-RETRY failed runs, without duplicating either.
- SYS-OBS run records are the data SEC-GDPR must export and expire.
- ENG-EXT's registry feeds the service discovery endpoint of the common base.

SEC-GDPR, SEC-CRYPTO and SEC-DEPS each also need a security evidence note, following the provided template.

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

- **SYS-BACKUP:** considered, then replaced by ENG-ADMIN so that every bundle has both frontend and backend work. First candidate if we add a feature at the MVP.
- **AI features:** AI-EVAL requires AI-NODE (5 points on one topic), and a real model adds a cost we cannot bound yet.
- **ENG-ASYNC, ENG-TEMPLATES, SYS-K8S, SEC-THREAT (3 each):** each adds a large new area on top of SYS-OBS. We keep one large feature for this selection and can revise at the MVP.
- **SEC-AUTH, SEC-SSRF, SYS-RELEASE:** kept as candidates if we add a feature at the MVP.
