# Additional feature selection

Status: **proposed**, waiting for the agreement of the whole team. Date: 14/11/2026.

## Rule and total

The subject asks for `D ≥ 2 × M`, where D is the total difficulty of the selected features and M the number of members. We are 4, so we need at least 8 points.

**Revised at the MVP (30/11):** ENG-ADMIN is dropped, so we select **14 points** (see [mvp-plan-update.md](mvp-plan-update.md)). The first selection had **16 points**, double the minimum. A feature only counts when all its acceptance criteria can be observed, so the margin lets us lose one or two features and still pass. The selection can be revised once at the MVP (01/12), then it is frozen.

| Domain | Features | Points |
|---|---|---|
| Software engineering | ENG-RETRY 2, ENG-EXT 2 | 4 |
| Systems | SYS-OBS 3, SYS-HEALTH 1, SYS-SECRETS 1 | 5 |
| Security | SEC-GDPR 2, SEC-CRYPTO 2, SEC-DEPS 1 | 5 |
| **Total** | 8 features, 3 domains | **14** |

## Ownership

### Owners from the GitHub issues (05/12, revised 11/12)

The assignee of the GitHub issue is the owner of a feature. This replaces the bundle table below, which is kept to show the first proposal and what each member wrote about their weakness.

| Feature | Points | Issue | Owner |
|---|---|---|---|
| SYS-OBS | 3 | #126 | vickyg-cmd |
| SEC-DEPS | 1 | #136 | vickyg-cmd |
| SYS-HEALTH | 1 | #127 | kamal999A |
| ENG-RETRY | 2 | #142 | kamal999A |
| SYS-SECRETS | 1 | #137 | kamal999A |
| SEC-GDPR | 2 | #133 | FranciscooGarciaa |
| SEC-CRYPTO | 2 | #132 | AlecBeausoleil |
| ENG-EXT | 2 | #135 | AlecBeausoleil |

Points per member: vickyg-cmd 4, kamal999A 4, FranciscooGarciaa 2, AlecBeausoleil 4, 14 in total. FranciscooGarciaa has fewer points but SEC-GDPR is the most complex single task (touches every table, requires token revocation, export and account deletion).

### First proposal (14/11)

4 points per person, so the effort is spread fairly. Every member works on both the clients and the server, so each bundle has a frontend part and a backend part. The subject asks us to choose against our weaknesses, so each owner writes what they are weak at and what the bundle will teach them.

The owners of bundles 1, 2 and 4 are proposed by kamal999A, matching the issues each member already owns: the boards (#18 to #20) for vickyg-cmd, the database ADR (#23) for FranciscooGarciaa, the framework ADR (#22) for AlecBeausoleil. Each of them confirms or swaps.

| Bundle | Features | Points | Frontend part | Backend part | Owner | Weakness and what I will learn |
|---|---|---|---|---|---|---|
| 1. Watching the product | SYS-OBS, SYS-HEALTH | 4 | web views of runs, failure rate, most failing AREA | run records, metrics, `/health` | vickyg-cmd _(to confirm)_ | _owner writes_ |
| 2. Users' data | SEC-GDPR, SEC-CRYPTO | 4 | "export my data" and "delete my account" in the web client | token encryption, full deletion, token revocation | FranciscooGarciaa | I am a beginner in security: I have never encrypted data or handled OAuth2 tokens. My Stack C spike showed how easily data leaks: the database accepted any document, the server connected as the database root user, the password was written twice in `.env`, and an error printed the database address in the logs. I want to learn how to keep a stolen database useless (encrypted tokens, a key kept outside the database) and how to delete a user completely, including their access at the other services. The export and delete pages keep me on the web side, on top of a server part I have never built. |
| 3. Running the product | ENG-ADMIN, ENG-RETRY | 4 | web administration area, failed runs with a replay action | roles, audit, retries, dead letter store | kamal999A | I am a frontend developer and have never built server-side reliability. In my Go spike, saving 1000 AREAs at the same time without a lock kept only 762 to 978. I want to learn how a server retries failed work without losing it or doing it twice. The administration area keeps me on the web side I know, but on top of a server part I have never built: roles, audit and replaying failed runs. |
| 4. Growing the product | ENG-EXT, SYS-SECRETS, SEC-DEPS | 4 | web and mobile show the server catalogue, nothing hard-coded | common node interface, secrets, dependency scanning | AlecBeausoleil | I have used secrets and `.env` files before, but only on small projects. This bundle goes further: a stack of several containers, 4 people sharing client secrets, and a scan of the whole git history. In my Stack B spike, Trivy found 4 vulnerabilities in the MariaDB driver that Spring Boot pins, which I had not seen coming, and my first server scan failed because Maven Central blocked my IP after too many requests. I want to learn how to keep secrets out of the repository, the images and the logs, how to scan dependencies on every contribution and block serious findings, and how to design one node interface so that adding a service does not touch the engine. The catalogue shown by web and mobile keeps me on the client side as well. |

## Each feature: the real need, why we take it, and when it is done

The customer quotes come from the catalogue. The real need is our own reading of the quote, as the subject asks. "Done when" lists the catalogue's acceptance criteria in our words: a feature counts only when all of them can be observed. The priority comes from [moscow-v2.md](moscow-v2.md).

### SYS-OBS — Observability (3)

- **Customer:** "I need to understand a workflow execution after it happened and see the product's behavior over time."
- **Real need:** after a workflow ran or failed, anyone can see what each step received and produced, and see trends: how much the product ran, which AREA fails most.
- **Why for us:** the common base already asks the mobile client to show what workflows did, so we have to record runs anyway. SYS-OBS makes that record the single source for history, metrics and web views.
- **Depends on:** the workflow engine, the database.
- **Owner and priority:** vickyg-cmd. Should.
- **Done when:** every run writes a record (AREA, user, timing, each node's inputs and outputs, result) that is never rewritten once finished; run count, failure rate and duration are served over HTTP in a format a standard monitoring tool reads as it is; a dashboard comes up with the stack and fills after a few runs, with no manual setup; the web client alone shows how much the product ran over a period and which AREA fails most; history, metrics and web views read one single store of run records.
- **How we show it:** run a workflow that fails, open its record, then the dashboard and the "most failing AREA" view.
- **Main risk:** our largest feature (3 points), with a dashboard tool new to the team. It is the first to slip, so it is a Should, not a Must.

### SYS-HEALTH — Health checks (1)

- **Customer:** "Tell me which dependency is failing."
- **Real need:** when the product breaks, see in one request which part is down (database, login provider, hook runner) without reading logs.
- **Why for us:** the product runs as several containers with Docker Compose, so a failure can come from many places. The answer must stay under one second even when a part is unreachable.
- **Depends on:** Docker Compose, the database, the hooks.
- **Owner and priority:** kamal999A. Must.
- **Done when:** one HTTP endpoint reports each dependency separately (at least the database, the login providers and what runs the hooks); a required dependency failing turns the answer into a failing status; it answers within one second even when a dependency hangs; it never shows a secret, a connection string or a stack trace.
- **How we show it:** stop the database container, then call `/health`: it names the database as failing, within one second.
- **Main risk:** the login providers are outside services, so a slow one could block the answer: every check needs its own timeout. The Stack C spike showed why the feature matters: `/ping` still said `ok` while the database was down.

### SEC-GDPR — Personal data compliance (2)

- **Customer:** "A user must be able to know what personal data we hold, export it and have it deleted without a developer."
- **Real need:** users control their own data alone: see it, download it, delete it.
- **Why for us:** we hold emails, passwords, third-party tokens, and run records that can copy content such as mail subjects.
- **Depends on:** authentication, SEC-CRYPTO (deleting an account revokes its tokens), SYS-OBS (retention of run records). We also have to document what deletion means for database backups.
- **Owner and priority:** FranciscooGarciaa. Should.
- **Done when:** a committed data inventory maps each piece of personal data to its purpose, where it is stored and how long it is kept; a logged-in user downloads their data from the web client as a machine-readable file; deleting an account leaves no personal data beyond what is documented as kept on purpose, and revokes or destroys their third-party tokens; the retention of run records is stated and enforced by the code; what deletion means for backups is documented.
- **How we show it:** export my data from the web client, delete my account, then search the database for my email and my tokens: nothing left.
- **Main risk:** it touches every table and needs SEC-CRYPTO and SYS-OBS first, so it comes late in the plan. It also needs a security evidence note.

### SEC-CRYPTO — Encryption at rest (2)

- **Customer:** "Assume an attacker obtains the database. Limit what the dump reveals."
- **Real need:** a stolen database must not give access to users' accounts on other services.
- **Why for us:** the common base makes us store delegated OAuth2 credentials so hooks can run unattended. They are the most sensitive data we hold.
- **Depends on:** OAuth2 subscription to services, the database. The key itself is handled by SYS-SECRETS.
- **Owner and priority:** AlecBeausoleil. Must.
- **Done when:** we show what a database copy exposed before encryption; third-party tokens are encrypted with an authenticated cipher, and the evaluator reads only ciphertext in the database; the key lives outside the code, the repository and the database, and how it is provided is documented; no token, clear or encrypted, appears in the logs of a full AREA run; key rotation is documented, including data encrypted with the old key; a token with one byte changed is detected and refused.
- **How we show it:** read the token column in the database (ciphertext only), then change one byte and run the AREA: the token is refused.
- **Main risk:** key rotation is a design question we have not tried yet: data encrypted with the old key must stay readable while the key changes. It is close to FranciscooGarciaa's architecture question, and it needs a security evidence note.

### ENG-ADMIN — Administration area (2)

**Dropped on 30/11 at the MVP revision.** The text below is kept as it was.

- **Customer:** "Support must administer the product without opening the database or stealing user credentials."
- **Real need:** support can stop a problem (disable a user, disable a broken service) and look at a user's AREA from the product itself, without database access and without seeing third-party tokens.
- **Why for us:** hooks run unattended for every user, so one broken service or abusive account affects everyone. Without an administration area, our only tool would be the database.
- **Depends on:** authentication with roles, SEC-CRYPTO (tokens stay hidden), SYS-OBS (the area links to run records instead of copying them), ENG-RETRY (failed runs to replay).
- **Owner and priority:** kamal999A. Could.
- **Done when:** an administrator role protects the area and a normal user is refused; administrators can look at and disable users and services: a disabled user can no longer log in, and AREAs using a disabled service stop triggering; administrators can look at a user's AREAs without seeing third-party tokens; every action that changes something is recorded with who did it and when; the area links to SYS-OBS run records instead of copying them.
- **How we show it:** log in as a normal user and get refused; as an administrator, disable a service and watch its AREAs stop firing; open the audit list showing who did it and when.
- **Main risk:** it is built on top of three other features, so it is the last one we can start. If the team loses a week, it is the first feature we drop at the MVP revision.

### ENG-RETRY — Retries and idempotency (2)

- **Customer:** "Transient errors should recover without performing the same side effect four times."
- **Real need:** a short failure of a third-party service must neither lose a reaction nor make it happen twice (two emails, two messages).
- **Why for us:** every REAction calls a third-party API, and hooks run with nobody watching, so nobody retries by hand. Failed work goes to a dead letter store where it can be inspected and replayed.
- **Depends on:** the workflow engine, the database.
- **Owner and priority:** kamal999A. Must.
- **Done when:** a failed node is retried automatically, a limited number of times with growing delays, stated before the evaluator causes a failure; no message broker is needed; a REAction with a side effect cannot happen twice during retries, and we can explain how; work that failed every retry is kept in a dead letter store, where it can be looked at and replayed; after the evaluator removes the cause, a replayed run succeeds; the number of retries and the delays are settings, not code; we can explain how retries, storage and "do it only once" depend on each other.
- **How we show it:** break a service on purpose, watch the retries with growing delays, find the run in the dead letter store, fix the service, replay it: the reaction happens once.
- **Main risk:** some third-party APIs give no way to tell "already done". The answer is the same as kamal999A's architecture question: a record of what was already done, checked before each attempt.

### ENG-EXT — Extensible connectors (2)

- **Customer:** "A new integration should not require rewriting the engine."
- **Real need:** adding a Service, Action or REAction touches only the new code and its registration.
- **Why for us:** 5 services and 10 Actions + REActions will be written by 4 people in parallel. A common interface keeps them from all editing the engine, and the service discovery endpoint the common base requires can be built from the same registry, so both clients show new nodes without a code change.
- **Depends on:** the workflow engine design, the service discovery endpoint.
- **Owner and priority:** AlecBeausoleil. Must.
- **Done when:** every node follows one documented interface, covering validation and execution; node types register at start-up, apart from the workflow engine, with no third-party code loaded at run time; the commit adding the last node type touches only that node and its registration, not the engine; HOWTOCONTRIBUTE.md gives a step-by-step procedure, and a trivial node is added with it during the defense; a new Action or REAction appears in `about.json` with no second hard-coded list and no change to its format.
- **How we show it:** follow HOWTOCONTRIBUTE.md live to add a trivial node, then show it in `about.json` and in the clients.
- **Main risk:** the interface is designed on the second day of the MVP (task M04), before any service exists. A wrong design is paid for by every service written after it.

### SYS-SECRETS — Secrets management (1)

- **Customer:** "Prove secrets do not leak through source, images or logs."
- **Real need:** API keys and client secrets never appear in the repository, the images or the logs, and a fresh clone starts from an example file.
- **Why for us:** at least 5 services, half through OAuth2, means many client secrets shared by 4 people.
- **Depends on:** Docker Compose.
- **Owner and priority:** kamal999A. Must.
- **Done when:** a secret scan over the current files and the whole git history is clean, or each old secret is documented as revoked, with proof; `.env.example` lists every required setting, with a description and a harmless placeholder; a fresh clone set up from that file starts the product, and the evaluator does it; secrets reach the containers through the environment, never through committed files or built images; no secret appears in any log, and the evaluator searches the logs of a full run.
- **How we show it:** run the secret scanner on the history, start the product from a fresh clone and `.env.example`, then search the logs for a secret.
- **Main risk:** one secret pushed by mistake stays in the history forever and has to be revoked. Every stack spike already kept `.env` out of git and committed only `.env.example`.

### SEC-DEPS — Dependency scanning (1)

- **Customer:** "Show that vulnerable dependencies become visible and actionable."
- **Real need:** we learn when a library we use has a known vulnerability, and a serious one blocks the contribution.
- **Why for us:** we have three codebases (server, web, mobile), each with its own dependencies, and the common base already requires CI on every contribution.
- **Depends on:** CI.
- **Owner and priority:** vickyg-cmd. Must.
- **Done when:** a dependency scan runs on every contribution, for the server and both clients; a stated severity threshold blocks the contribution, shown in the CI history or caused live with a known vulnerable dependency; the latest report can be opened, and we can explain its most serious open finding; accepted findings are written down with the reason and what protects us; we can explain how a newly published vulnerability reaches us.
- **How we show it:** open a pull request that adds a known vulnerable package: the check turns red and the merge is blocked.
- **Main risk:** a threshold on everything blocks every build. In the Stack C spike, Trivy found 90 vulnerabilities in the Android build tools and 0 in what the app ships, so the threshold applies to shipped dependencies only. The Stack B scan also failed once because Maven Central blocked too many requests, so the CI keeps a dependency cache. It needs a security evidence note.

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
