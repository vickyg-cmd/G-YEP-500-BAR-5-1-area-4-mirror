# ADR 0005 — Authentication: passwords, sessions and protected routes

Issue #60. Date: 27/11/2026. Owner: FranciscooGarciaa. Status: **proposed**, to accept by the team. Evidence: [research 01](../research/01-password-hashing.md), [02](../research/02-session-token.md) and [06](../research/06-password-rules.md).

## Context

Users need accounts to own workflows. Three features we selected depend on how login works:

- **SEC-GDPR:** after an account is deleted, nothing that belonged to it may still work.
- **ENG-ADMIN:** a disabled user can no longer authenticate.
- **SEC-CRYPTO:** a copy of the database must reveal as little as possible.

## Decision

| Question | Decision | Evidence |
|---|---|---|
| how passwords are stored | argon2id, 19 MiB, 2 passes, 1 thread (OWASP minimum): 12.9 ms per hash | research 01 |
| which passwords are accepted | at least 15 characters, at most 128, no composition rule (NIST SP 800-63B-4) | research 06: 8 characters accepts 2087 of the 10 000 most common passwords, 15 accepts 1 |
| an unknown email at login | the same `401 Invalid email or password`, after verifying a dummy hash, so both answers take the same time | research 01: 0.0 ms against 12.2 ms without it, 10.8 ms for both with it |
| what login returns | an opaque session token: 32 random bytes, only its SHA-256 stored, valid 7 days | research 02: a JWT checked by signature only kept working after the account was deleted |
| which routes are protected | all of them, by a global guard. A route is open only with `@PublicRoute()` (register, login, ping, the OpenAPI page) | a test calls every workflow route without a token and expects `401` |
| logout | deletes this session only; other devices stay logged in | test |
| emails | compared in lower case: `Ana@X.com` and `ana@x.com` are one account | test |

The password and the token never appear in the logs: a test captures everything the server writes during register and login and searches it.

## Alternatives not taken

| Alternative | Why not, for us |
|---|---|
| bcrypt | ignores everything after 72 bytes, and is slower for us at its minimum settings (71 ms) |
| JWT | to make deletion and disabling take effect at once, the guard must read the database anyway, and then a session is as fast (0.395 ms against 0.481 ms) and also gives a real logout |
| routes open by default, protected one by one | a new route that forgets its guard would be open. Here it is closed |
| 8 characters, the ASVS minimum | lets `password` and `12345678` through |

## Consequences

- Each protected request reads the session from the database: about 0.4 ms (research 02).
- Users and sessions are in memory until the database (#56): `UsersRepository` and `SessionsRepository` are replaced by PostgreSQL versions, with `sessions` linked to `users` by `ON DELETE CASCADE`.
- Expired sessions are deleted at each login.
- Registration still says "Email already used". A user needs that message; guessing is limited by rate limiting (SEC-AUTH), which we did not select.
- OIDC login (Final) ends the same way: once the provider confirms the user, the server creates the same kind of session.
