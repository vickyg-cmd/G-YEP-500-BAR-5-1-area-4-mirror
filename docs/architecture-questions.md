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

## vickyg-cmd

_To write._

## AlecBeausoleil

_To write._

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
