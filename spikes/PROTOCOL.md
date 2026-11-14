# Stack spike protocol

The three stacks are tested with the same tests, the same timebox and the same tools, so that our decision matrices compare the same things.

**One timebox of 60 minutes for the whole stack**, within the 40 to 90 minutes the bootstrap gives an exercise. Tests 1 to 5 are done in order. When the 60 minutes end, we stop, working or not, and write down where we were: how far a stack gets in the same time is part of the comparison. Tests 6 to 8 are single commands or questions and are done after the timebox.

| Stack | Web | Mobile | Server | Data | Tested by |
|---|---|---|---|---|---|
| A | React | React Native | NestJS | PostgreSQL | kamal999A |
| B | Flutter Web | Flutter | Spring Boot | MariaDB | AlecBeausoleil |
| C | Vue | Kotlin | FastAPI | MongoDB | FranciscooGarciaa |

## Tests

| # | Test | Matrix criterion |
|---|---|---|
| 1 | Server listening on port 8080, read from the `PORT` environment variable. `GET /ping` answers exactly `{"status":"ok"}`. Checked with `curl http://localhost:8080/ping` | Proof of concept |
| 2 | Database in Docker: save an AREA and list it, still there after a server restart. A broken JSON body or an empty field gets a `400` with a clear error | Fits the need, Security |
| 3 | A job that runs every N seconds with no client open (the hook), and the OpenAPI description with its browsable page | Fits the need, Ecosystem |
| 4 | Web client: a page showing the server status and the AREA list | Fits the need, Proof of concept |
| 5 | Mobile client: the user types the server address and sees the server status | Fits the need, Proof of concept |
| 6 | Dependency scan, same tool for everyone, run in `spikes/stack-<letter>/`: `docker run --rm -v "${PWD}:/src" aquasec/trivy fs --scanners vuln /src`. Write down the Trivy version it prints. `--scanners vuln` keeps Trivy from reading local `.env` secrets | Security |
| 7 | Measurements below | Proof of concept |
| 8 | Team survey: for each of the 12 technologies, every member answers "never used", "tried" or "shipped" | Team strengths |

Before checking with curl, make sure the program answering is yours: another server already on port 8080 gives a false result.

## Measurements

Write each number with the command that produced it.

- minutes spent on each test, and whether its target was reached
- build time
- time from start to first answer
- memory used while waiting
- number of dependencies
- lines of code we wrote

## Output

`spikes/stack-<letter>/SPIKE.md`, with the code in `spikes/stack-<letter>/` (`server/`, `web/`, `mobile/`). For each test: where we were when the timebox ended, what took the most minutes, and what we would need to go further.
