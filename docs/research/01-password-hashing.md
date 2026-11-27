# Research 01: how the server hashes passwords

Issue #60 (local authentication). Date: 25/11/2026. Owner: FranciscooGarciaa. Status: **decided**.

## Question

Issue #60 says the password is "hashed, never stored or logged in clear". Which algorithm, with which settings, and what else can leak through login?

It matters because a stolen `users` table must not give the passwords back, and many people reuse their password on other sites.

## Options

| Option | Idea |
|---|---|
| **argon2id** | the winner of the Password Hashing Competition, recommended first by OWASP. It costs memory as well as time, so guessing on graphics cards is expensive |
| **bcrypt** | older and very widespread, recommended by OWASP when argon2id is not available. It only costs time |
| a fast hash (SHA-256) | not considered: it is built to be fast, so an attacker tests billions of passwords per second |

## Experiment

```sh
cd docs/research/01-password-hashing
npm install
npm start
```

[`experiment.mjs`](01-password-hashing/experiment.mjs) measures three things:

1. the time to hash one password with each option, median of 20 runs;
2. what happens with two passwords that share their first 72 bytes;
3. how long a login takes for an existing user with a wrong password, compared with an unknown user.

The libraries are `@node-rs/argon2` and `@node-rs/bcrypt`. They come prebuilt for each platform, so `npm install` compiles nothing, inside or outside Docker.

## Result

Apple M3 Pro, Node 26.13.1, 25/11/2026. Full output in [`result.txt`](01-password-hashing/result.txt).

**1. Hashing time** (one password, median of 20)

| Settings | Time |
|---|---|
| argon2id, 19 MiB memory, 2 passes (OWASP minimum) | 12.9 ms |
| argon2id, 64 MiB memory, 3 passes | 101.0 ms |
| bcrypt, cost 10 (OWASP minimum) | 71.2 ms |
| bcrypt, cost 12 | 284.6 ms |

**2. bcrypt ignores everything after 72 bytes**

| Test | bcrypt | argon2id |
|---|---|---|
| registered with `72 × "a" + "first-ending"`, login with `72 × "a" + "a-completely-different-ending"` | **accepted** | refused |
| registered with `18 emoji + "secret-part"`, login with the 18 emoji only | **accepted** | — |

An emoji is 4 bytes in UTF-8, so a password of 18 emoji has already used up the 72 bytes. Everything typed after them is ignored.

**3. Login time leaks which usernames exist**

| Login | Naive code | Protected code |
|---|---|---|
| existing user, wrong password | 12.2 ms | 10.8 ms |
| unknown user | **0.0 ms** | 10.8 ms |

The naive code answers at once when the user does not exist, so an attacker who measures the answer time learns which usernames are real. The protected code always verifies a hash: the real one, or a dummy one for an unknown user. Both answers then take the same time. Even with the correct password of another account, an unknown username is still refused.

## Decision

**argon2id with 19 MiB of memory, 2 passes and 1 thread**, which is the OWASP minimum, and **always verify a hash at login**.

1. **No silent limit.** With bcrypt we would have to refuse passwords over 72 bytes, or accept that the end of a long password does not count. argon2id has no such limit.
2. **Cheap for us, and memory-hard for an attacker.** It takes 12.9 ms per login on our server, 5 times less than bcrypt at cost 10 (71.2 ms). Every guess also needs 19 MiB of memory, which is what makes attacks on graphics cards costly according to OWASP. We did not measure attacker hardware ourselves.
3. **One message and one duration for every failed login.** The server answers `401 Invalid username or password`, whether the user exists or not.

We do not take bcrypt for this project. It is still a sound choice, but its 72-byte limit would be one more rule to explain and test, and it is slower for us with the minimum settings.

Raising the memory to 64 MiB costs 101 ms per login. That is acceptable, but with four people testing on laptops, the minimum is enough for the MVP. The settings are configuration, so we can raise them later without a migration: argon2id stores its settings in each hash.

## Limits

- The times come from one laptop. The server in Docker may be slower; we measure again at the MVP.
- The timing protection covers the hash only. Registration still reveals that a username is taken ("username already used"). That is accepted, because a user needs that message, and it is the reason SEC-AUTH (rate limiting) exists. We did not select SEC-AUTH.
- 20 runs give an order of magnitude, not a precise benchmark.

## Follow-up

Which passwords are accepted at registration (length, composition rules) is decided in [research 06](06-password-rules.md): at least 15 characters, at most 128.
