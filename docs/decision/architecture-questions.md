# Architecture questions

The Plan milestone asks each member to identify at least one significant technical question to investigate. Each member writes their own section: the question, why it matters for AREA, what we already know, the options, and how we will answer it.

## kamal999A — How does a hook avoid handling the same event twice, even after a restart?

### Why it matters

The subject says hooks "must avoid treating the same occurrence as a new event indefinitely", and that how events are "identified, scheduled and persisted is an architectural decision to document and defend". If a hook sees the same new email twice, its REActions run twice: two messages sent, two files created. Users would stop trusting the product.

### What I already know from my spikes

- **Stack A spike:** after a restart, the server reloads every saved AREA from PostgreSQL and restarts its timer. But nothing remembers which events were already handled, so a polling hook would handle them again.
- **Go spike:** 1000 saves at the same moment without a lock kept only 762 to 978. Two hook runs at the same time can make the same mistake with "already seen" data.

### Options to investigate

| Option | Idea | What I need to find out |
|---|---|---|
| Last seen position | each hook stores the id or date of the last event it handled, and asks the service only for newer ones | does every service we choose give a reliable order, and what happens to events that share the same date? |
| Fingerprint of each event | each handled event is stored with a unique key (service, AREA, event id), and the database refuses a second insert | how fast does this table grow, and when can old rows be deleted? |
| Webhooks from the service | the service calls us instead of us polling | which of our services offer webhooks, and services can also send the same webhook twice |

### How I will answer it

During the MVP (task M15, hook scheduler, in `planning/project-wbs.md`), I will build a hook against one real service. I will stop the server in the middle of a run, start it again, and count how many times each REAction ran, first without protection, then with each option. The result goes in an ADR.

It is linked to my feature ENG-RETRY: a retried REAction must not run twice either, so both need the same "already done" record.

## vickyg-cmd — Can one run record store serve the web client, the metrics endpoint and the dashboard without duplicating data or slowing down any of them?

### Why it matters

SYS-OBS requires that "history, metrics and web views all read from one single store of run records". If we use a separate store for metrics (a counter, a time-series table), it can go out of sync with what the web client shows. If we run aggregation queries on the same table the web client uses, every `/metrics` call could slow every `/workflows/:id/runs` call. The subject also asks for a dashboard that fills after a few runs with no manual setup, which means the metrics must be ready at the moment a run is saved, not rebuilt from scratch on each request.

### What I already know from my spikes

- **Stack C spike:** the spike server had `/api/status` returning the full state of the application. When the database was down, that endpoint still returned `{"status": "ok"}` because it read from memory, not from the real dependency. Separating "is the system healthy" from "is the data correct" is not obvious.
- **The existing run records design:** `runs` already stores start time, end time, outcome and each node's inputs and outputs. That is the data both the web client and the metrics need: outcome gives failure rate, end minus start gives duration, counting rows gives run count.
- **What the architecture document says:** "A finished run is never changed." That constraint means aggregations are over an append-only table, which is easier to cache and to index.

### Options to investigate

| Option | Idea | What I need to find out |
|---|---|---|
| Aggregate on the fly | each `GET /metrics` runs a `COUNT`, `AVG` and `GROUP BY` directly on the `runs` table | how slow is this with 10 000 rows? Does it block the web client's queries? |
| Materialised view | a PostgreSQL materialised view pre-computes the aggregates, refreshed after each run | how often to refresh, and does a stale view by a few seconds matter for a dashboard? |
| In-memory counters | the server keeps counters in memory, updated each time a run is saved | counters reset on restart; are they still correct enough for a demo? |
| Separate metrics table | each run writes one summary row to a `run_metrics` table (outcome, duration) for fast aggregation | does one extra insert per run add enough latency to matter? |

### How I will answer it

During the MVP, I will save 100 runs to the database and measure the time of each aggregation query on the `runs` table directly. If it stays under 100 ms, the simplest option (aggregate on the fly) works and I keep the single store. If it is too slow, I add a materialised view or in-memory counters and document the trade-off.

For SYS-HEALTH, the linked question is: how do we check each dependency (database, hook runner, auth providers) within one second even if one of them hangs? The answer is a per-check timeout with `Promise.race` or `AbortController`, so a slow dependency does not block the response. I will verify it by stopping the database container and timing the `/health` response: it must name the database as failing in under one second.

Both results go in a note in `docs/architecture-questions.md` once measured.

## AlecBeausoleil — Can a Flutter Web client meet WCAG AA?

### Why it matters

The subject requires both clients to meet the AA level of WCAG, and an accessibility audit report that says what was measured, with which tool, and what was left unfixed. If the web client cannot reach AA, we find out in the last weeks, when changing the client framework would mean rewriting every page.

### What I already know from my spike

- **Stack B spike:** one Flutter project built both the web page and the Android app, and both showed the same screen. That is the reason to choose Flutter: one codebase for two clients.
- Flutter Web draws the page itself instead of producing normal HTML elements. As far as I know this means a screen reader only sees what Flutter exposes, and I have not checked it yet.
- I did not test accessibility in the spike. It is the main thing my stack did not cover.

### Options to investigate

| Option | Idea | What I need to find out |
|---|---|---|
| Flutter Web for the web client | keep one codebase and fix accessibility gaps in it | can a screen reader read the page, can I reach every control with the keyboard, are the contrast and text sizes enough? |
| Flutter for mobile only | build the web client with a normal HTML framework, keep Flutter for Android | how much code do we lose by not sharing it, and is the workflow builder easier to make accessible in HTML? |
| Decide after a small audit | build the register and login pages first and audit them | how long the audit takes, and which tool gives usable results |

### How I will answer it

During the MVP, when the web client skeleton is built (task M03 in `planning/project-wbs.md`), I will audit the register and login pages with an accessibility checker and a screen reader, and try to use them with the keyboard only. I will write down every failure and whether I could fix it in Flutter. If the failures cannot be fixed, we change the web client framework at the MVP revision, before the builder exists. The result goes in my ADR on the framework (#22).

## FranciscooGarciaa — How do we keep users' OAuth2 tokens safe, while hooks can still use them when nobody is logged in?

### Why it matters

The subject says the tokens a user gives us "are persisted so hooks can act" while the user is away, and that we must document their lifecycle. These tokens open the user's mailbox, files and chats. If our database leaks, or an administrator looks at it, readable tokens would give full access to every user's accounts. But the hook must read them in clear text to call the service, so we cannot simply hash them like a password.

### What I already know from my spike

- **Stack C spike:** MongoDB accepts any document, so nothing in the database itself stops a token being saved in clear text. The server connected as the database root user, and the database password was written twice in `.env`.
- **Same spike:** when the database was down, the full error with the database address went to the server log. Tokens must never end up in logs or error messages either.

### Options to investigate

| Option | Idea | What I need to find out |
|---|---|---|
| Encryption in the server | the server encrypts each token before saving it, with a key kept outside the database | where the key lives (SYS-SECRETS), and how to change the key without breaking every saved token |
| Encryption by the database | the database encrypts the column or the field (`pgcrypto` for PostgreSQL, field encryption for MongoDB) | does the key still travel with every query, and is it visible in the database logs? |
| Key manager | an outside service (Vault or a cloud key manager) holds the key and encrypts for us | is it worth one more service in Docker Compose for a project of our size? |

For every option, I also need to know what happens to tokens over time: refreshing them when they expire, and revoking them at the provider when a user deletes their account.

### How I will answer it

During the MVP (task M13, OAuth2 subscription with encrypted tokens, in `planning/project-wbs.md`), I will save a real token from one service. Then I will copy the whole database and search the copy for the token: it must not be found. I will change the key and check that saved tokens still work. Finally, I will delete a test account and check at the provider that its access is gone. The result goes in an ADR.

It is linked to my features: SEC-CRYPTO (tokens encrypted at rest) and SEC-GDPR (deleting an account must revoke its tokens), and to ENG-ADMIN, where administrators must not see tokens.
