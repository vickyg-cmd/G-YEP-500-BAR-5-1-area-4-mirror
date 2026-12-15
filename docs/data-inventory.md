# Data inventory

Issue #133 (SEC-GDPR). The personal data AREA holds, why, where and for how long.

## What we hold

| Data | Why | Where | Kept until |
|---|---|---|---|
| Email | to log in | `users.email` | the account is deleted |
| Password, hashed with argon2id | to log in | `users.password_hash` | the account is deleted |
| Date of registration | to know the age of the account | `users.created_at` | the account is deleted |
| Session: SHA-256 of the token, its end | to stay logged in | `sessions` | log out, or at most an hour after it ends (7 days) |
| Workflows: name, nodes and their parameters, which can hold any text the user wrote | to run them | `workflows`, `workflow_nodes` | the account is deleted |
| Run records: what each node received and produced, such as the title of an issue or a file name | to show the history and why a run failed | `runs` | **90 days**, or the account is deleted |
| Service tokens, encrypted with AES-256-GCM (#132) | to act on the services the user connected | `service_tokens` | the account is deleted |
| Events already handled: ids from the services, such as a repository and an issue number | not to run twice for one event | `handled_events` | the workflow or the account is deleted |
| Connection being made: user id and service | to finish connecting a service | memory of the server | 10 minutes after it started, then removed at the next connection or restart |

Outside the database:

| Data | Where | Kept until |
|---|---|---|
| Workflow ids (no name, no email) | Prometheus, from `/metrics` | 15 days, the default of Prometheus |
| Workflow ids and event ids, which can name a repository | logs of the server container | the container is removed |
| Session token | the browser (session storage) or the phone | log out or, in the browser, the tab is closed |

## Export

`GET /auth/me/export`, or "Download my data" in the web client, gives the account, the workflows, the run records and the connected services as JSON. It leaves out the password hash, the sessions and the service tokens: whoever got the file could use them. It also leaves out the ids of the events already handled, which only serve to not run twice.

## Deletion

`DELETE /auth/me`, or "Delete my account" in the web client:

1. deletes the workflows and their runs, so nothing starts any more;
2. asks each connected service to revoke our access, then destroys our tokens. If a service does not confirm, the deletion goes on and the user is told to remove AREA in that service's settings;
3. deletes the sessions and the user. In PostgreSQL every table of a user follows by itself (`ON DELETE CASCADE`).

**Deliberately kept:** nothing in the database. The ids in Prometheus and the logs above no longer lead to anybody once the account is gone, except an event id that names a repository.

What a workflow already did in another service (a task, a comment, a file) stays there: it belongs to the user's account in that service.

## Retention of run records

`DataRetention` (`server/src/account/data-retention.ts`) deletes the runs older than `RUN_RETENTION_IN_DAYS` (90 by default) and the expired sessions, when the server starts and then every hour. A test checks it.

90 days is our choice: long enough to look into a failure, short enough not to pile up data.

## Backups

There are **no backups** today: the only copy is the `db-data` volume of Docker Compose, so a deletion is final at once.

If backups are added, a deleted account would still be in the older ones. They must then be kept for a stated time, and the accounts deleted since must be deleted again after a restore. Both must be written here first.
