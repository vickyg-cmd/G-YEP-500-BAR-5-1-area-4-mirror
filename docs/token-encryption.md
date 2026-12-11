# Token encryption

Issue #132 (SEC-CRYPTO). How the OAuth2 tokens of the users are protected in the database.

## How

The server encrypts each token with **AES-256-GCM** before saving it (`server/src/oauth/aes-token-cipher.ts`). GCM also authenticates: a token whose bytes changed is refused, and the run fails with "connect it again".

The user and the service are part of what is authenticated, so somebody who can write in the database cannot give one user's token to another.

What is stored in `service_tokens.encrypted_token`:

| Version | Key id | Nonce | Tag | Encrypted text |
|---|---|---|---|---|
| 1 byte | 4 bytes, from the SHA-256 of the key | 12 bytes, random each time | 16 bytes | the access and refresh tokens |

The key is in `TOKEN_ENCRYPTION_KEY`, in `.env` only: not in the repository, the image or the database. With a database and no key, or a wrong one, the server does not start.

### Why in the server

| Option | Why |
|---|---|
| **In the server** | the database never sees the key or a token |
| In the database (`pgcrypto`) | the key travels to the database with every query, and can end up in its logs |
| Key manager (Vault, cloud) | one more service to run, too much for our size |

We did not compare them by experiment.

## Changing the key

1. Make a key: `openssl rand -base64 32`.
2. In `.env`, move the old key to `TOKEN_ENCRYPTION_PREVIOUS_KEYS` and put the new one in `TOKEN_ENCRYPTION_KEY`.
3. Start the server again. It encrypts every token with the new key and logs `Key rotation: <n> tokens moved to the current key`.
4. Empty `TOKEN_ENCRYPTION_PREVIOUS_KEYS` and start again.

| Data encrypted with the previous key | What happens |
|---|---|
| the old key is in `TOKEN_ENCRYPTION_PREVIOUS_KEYS` | moved to the new key, the users see nothing |
| the old key is lost | refused and kept, the users must connect again |
| an old copy of the database | still readable with the old key |

So if a key **leaked**, changing it is not enough: the tokens themselves must be revoked at each service, and the users connect again.

## Tokens saved before #132

They were readable, so a migration deletes them: their users connect again. An old copy of the database still holds them.

## Checks

On 11/12/2026, on a real server and PostgreSQL 17, with a fake Dropbox. The workflow code was the one of #131 (Timer, then upload a file):

| Check | Result |
|---|---|
| search a dump of the database for the tokens and the key (plain, hexadecimal, base64) | not found |
| a workflow run that uses the token | succeeded |
| change one byte of the token in the database | the run failed: "changed since it was saved" |
| change the key, then remove the old one | the token was moved, the run succeeded |
| start with another key | a warning, and the run failed: "a key we do not have" |
| search the logs of the server and the database for the tokens, the keys and the encrypted bytes | not found |

The last check first found part of an encrypted token: when PostgreSQL refuses a query, NestJS logged its values. They are now hidden for every query (`server/src/database/hide-query-values.ts`).

## Limits

- Somebody who controls the server has the key and the tokens. This protects a stolen database, not a stolen server.
- The user, the service and the expiry date are not hidden.
- An older token put back in its own row is accepted: it was valid there.
