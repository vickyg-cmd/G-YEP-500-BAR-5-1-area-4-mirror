# Secrets

Issue #70 (SYS-SECRETS, first part).

## Rules

- A real secret only goes in `.env`, at the root. Git ignores it, and it is not copied into the Docker images.
- `.env.example` lists every setting, with a description and a harmless value. A new setting is added there in the same pull request as the code that reads it.
- A `VITE_` setting is written into the web page, so it is never a secret.
- No password, token or key is written to a log.
- A secret that was committed counts as leaked, even if a later commit removes it: it must be revoked first, then replaced.

## The secret scan

```sh
./scripts/secret-scan.sh
```

It needs Docker. It reads every commit of the current branch and fails if it finds a possible secret. Changes that are not committed yet are not scanned.

CI runs the same command on every pull request and on `main` (the `secrets` job of `.github/workflows/ci.yml`). Its checkout takes the whole history (`fetch-depth: 0`), or only the last commit would be scanned.

### Why gitleaks

- It reads the Git history, not only the files as they are now. A secret removed by a later commit is still found.
- It is free and open source, and runs from one Docker image, so there is nothing to install.
- It runs on our machines and in CI with the same command. We run it without network access.
- It comes with rules for common token formats, so we write none ourselves.

We did not compare it with other scanners by experiment.

### Results

| Date | Scanned | Result |
|---|---|---|
| 30/11/2026 | `main`, 125 commits | no leaks found |
| 30/11/2026 | a temporary repository with one fake, random token | 1 leak found, exit code 1 |
| 30/11/2026 | a folder Docker cannot read | before the fix: "0 commits scanned", "no leaks found", exit code 0. Now: exit code 1 |

## Logs

On 30/11/2026, I ran the server of `main` and used it with marked values: register, login, a wrong password, a refused password, broken JSON that holds a password, an invalid token, logout, health, and a workflow that the Timer ran twice. I searched the 32 log lines for the passwords, the invalid token, the session token and the e-mail address: none of them was there.

That run had no database and no third-party service.

On 01/12/2026, I repeated it on the whole product started with Docker Compose, with PostgreSQL and a real Todoist token, after the demo workflow had created and closed real tasks. I searched the 220 log lines of the containers for the Todoist token, both database passwords and the password of the test account: none of them was there, no line held a bearer token, and the server logged no warning or error. The database passwords were test values.

The server tests also check that passwords and session tokens are not logged.

## Limits

- A scanner recognises known formats and random-looking values. A simple password written in the code can pass, so reviewers still look for it.
- `git log -p` shows no diff for a merge commit, so a secret added while resolving a conflict is probably not seen (not tested).
- The full history of every branch, with each old finding explained, is part of the Final (FIN-06).
