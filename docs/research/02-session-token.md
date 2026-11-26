# Research 02: what login returns, a JWT or an opaque session token

Issue #60 (local authentication). Date: 25/11/2026. Owner: FranciscooGarciaa. Status: **decided**. The clients (#72 web, #75 mobile) are not affected: they keep a string and send it as `Authorization: Bearer <token>`, as documented in the OpenAPI description (#76).

## Question

Issue #60 says login "returns a token", and protected routes refuse a missing or invalid one with `401`. Which kind of token?

It matters for more than login:
- **SEC-GDPR** (my feature): after an account is deleted, nothing that belonged to it may still work.
- **ENG-ADMIN**: "a disabled user can no longer authenticate".
- Logout must really log out.

## Options

| Option | Idea |
|---|---|
| **A. JWT, signature only** | the server signs `{ user id, expiry }` with a secret. To check a token, it only checks the signature: no database |
| **B. JWT, then load the user** | the same token, but the guard also reads the user from the database on every request |
| **C. Opaque session** | the server gives a random 32-byte token and keeps only its SHA-256 in a `sessions` table, linked to the user with `ON DELETE CASCADE` |

## Experiment

```sh
cd docs/research/02-session-token
export RESEARCH_DB_PASSWORD=any-local-value
docker compose up -d --wait
npm install
npm start
docker compose down
```

[`experiment.mjs`](02-session-token/experiment.mjs) runs against a throw-away PostgreSQL 17, on port 5433 so it does not clash with the project database. It:

1. creates a user and gives it one token of each kind;
2. measures one check of each kind, median of 1000;
3. tampers with tokens;
4. lets a token expire;
5. deletes the account while the tokens are still live.

## Result

Apple M3 Pro, Node 26.13.1, PostgreSQL 17 in Docker (Colima), 25/11/2026. Full output in [`result.txt`](02-session-token/result.txt).

| Test | A. JWT, signature only | B. JWT + load the user | C. Opaque session |
|---|---|---|---|
| fresh token | accepted | accepted | accepted |
| cost of one check (median of 1000) | **0.025 ms** | 0.481 ms | 0.395 ms |
| user id changed in the token | refused (bad signature) | refused | — |
| `"alg": "none"`, no signature | refused (algorithm not allowed) | refused | — |
| one character changed | refused | refused | refused |
| expired 1 s ago | refused | refused | refused (`expires_at`) |
| **account deleted, token still live** | **accepted** | refused | refused |
| sessions left after deletion | — | — | 0 (cascade) |

## What it shows

- **A is not enough for us.** A deleted user's JWT keeps working until it expires. With a 15-minute expiry, that means 15 minutes of access after the account is gone. That breaks SEC-GDPR and ENG-ADMIN.
- **Once we add the database check (B), the JWT loses its only advantage.** B and C both read the database on every request, and C is even a little faster: 0.395 ms against 0.481 ms, because B also checks a signature.
- **C can do what B cannot.** It can log out one device (delete one row) without logging out the others, and needs no signing secret. Account deletion removes every session through `ON DELETE CASCADE`, which ADR 0003 already plans for SEC-GDPR.
- **The tampering tests pass for every option**, as long as the JWT library is told which algorithm to accept (`algorithms: ['HS256']`). Without that setting, `alg: none` is the classic JWT attack.

## Decision

**C. Opaque session token**: 32 random bytes, sent as `Authorization: Bearer <token>`, with only its SHA-256 stored in `sessions(token_hash, user_id, expires_at)`.

Before the experiment, I expected to use a JWT, the most common choice with NestJS. The evidence above changed my mind: the check that makes a JWT safe enough for us costs as much as a session, and a session also gives a real logout.

- **Why hash the token in the table:** if the database leaks, the attacker cannot use the stored values as tokens. SHA-256 is enough here, unlike for passwords, because the token is 32 random bytes and cannot be guessed. This is the same idea as SEC-CRYPTO: a database dump must reveal as little as possible.
- **For both clients**, nothing changes compared with a JWT: they keep a string and send it in the `Authorization` header.

We do not take JWT for this project. It is a good fit when many servers must check a token without a shared database. We have one server and one database, and we need deletion and disabling to take effect at once.

## Limits

- **One check per request costs about 0.4 ms**, measured on a laptop with the database on the same machine. At our scale (a few users, a hook every few seconds) this is negligible. An index on `token_hash` (its primary key) keeps it constant.
- **Expired rows stay in the table** until something removes them. We delete them at login, or in a daily job. The retention is written in the SEC-GDPR data inventory.
- **Where the web client keeps the token** (XSS risk) is a separate question: research 06, for #72.
- **OIDC login (Final)** will end the same way: once the provider confirms who the user is, we create the same kind of session.
