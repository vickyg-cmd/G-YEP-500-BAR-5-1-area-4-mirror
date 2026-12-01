# Research 11: where to retry a REAction that fails

Issue #69 (ENG-RETRY, first part). Date: 29/11/2026. Owner: kamal999A. Status: **decided**. The second part of ENG-RETRY (no duplicate effect, dead letter store, replay) comes in the Final.

## Question

ENG-RETRY asks: "a failed node is retried automatically a bounded number of times with growing delays", and "the retry policy, attempts and delays are configuration". Every REAction calls a third-party service, and a short failure of that service must not lose the REAction.

Two choices:

1. **Where** the retry lives.
2. **How long** to wait between attempts.

The team's main rule for features applies here: a feature works on its own, so that a problem in it, or removing it, does not affect the rest of the product.

## Options

| | A. A wrapper around each REAction | B. A loop inside the engine | C. Each service retries itself |
|---|---|---|---|
| Idea | when the server starts, each REAction is wrapped: its `execute()` is tried again after a failure | `runReaction()` in the engine tries `execute()` again | each service file has its own loop |
| Separate from the rest | **yes**: one folder, `src/retries/`, and one line where the registry is built | no: mixed into the engine's code | no: copied into every service |
| Removing the feature | delete the folder and that one line | edit the engine | edit every service |
| The engine changes | no | yes | no |
| Same rule for every service | yes | yes | no: each member writes it their own way |
| Retries seen in the run record | when every attempt fails: the node's error says how many attempts were made. A success after a retry only shows in the log | every attempt | no |

## Decision

**A. A wrapper around each REAction**, in `src/retries/`:

- `withRetries(services, policy)` returns the same services, with each REAction's `execute()` wrapped. Actions (triggers) are not wrapped: the hook scheduler asks them again at its next check, 30 seconds later.
- On a failure, the wrapper logs it, waits, and tries again. After the last attempt, it fails with `failed after <n> attempts: <last error>`, which the engine records as the node's error, as for any failure.
- It is connected in one place, `src/nodes/nodes.module.ts`, where the registry is built. The engine, the validator and `about.json` do not know about it.

**Growing delays: each delay is twice the one before** (exponential backoff): 5 s, then 10 s, by default, the values measured in [research 13](13-measured-settings.md). A service that is briefly overloaded gets more and more time to recover, and a fixed delay would hit it again at the same rhythm.

**Configuration, with defaults:** `RETRY_MAX_ATTEMPTS` (default 3, from 1 to 10) and `RETRY_FIRST_DELAY_IN_SECONDS` (default 1, from 1 to 3600). Unlike `PORT`, they have a default, because the product works the same way without them. A value outside its range stops the server at start-up, like a wrong `PORT`. Seconds, like the hook settings, so every time setting of the server uses one unit.

**Every wait is capped at one hour.** Without a cap, the doubling overflows: with 40 attempts the last wait would be 2³⁸ seconds. Node cannot wait more than about 24.8 days in one timer, and above that it silently waits 1 ms instead, so a large setting would hit the service in a fast loop: the opposite of what it asks. The two maximums and the cap keep every wait under that limit.

We do not take B for this project: it mixes the retry policy into the engine, and the feature could not be removed without editing it. We do not take C for this project: four members would write four different retry loops.

## Evidence

```sh
cd server
npx vitest run test/retries
```

| Test | Result |
|---|---|
| a fake REAction fails twice, then works | 3 attempts, waits of 1 s then 2 s, its values are returned |
| it works at the first attempt | 1 attempt, no wait |
| every attempt fails | 3 attempts, then `failed after 3 attempts: The service is down` |
| a whole workflow run whose REAction fails twice | the run is `succeeded` |
| a whole workflow run whose REAction always fails | the run is `failed`, and the node's error names the 3 attempts |
| the Actions | not wrapped |
| a wait after 9 failed attempts with a first wait of 3600 s | capped at 3600 s |
| `RETRY_MAX_ATTEMPTS=11`, `RETRY_FIRST_DELAY_IN_SECONDS=3601` | refused at start-up |

The tests pass a fake `wait` that records the delays instead of waiting, so they are exact and take no time.

## Limits

- **A REAction may run more than once.** If the service did the work but its answer was lost, the next attempt does it again: two tasks instead of one. Preventing it is the second part of ENG-RETRY (Final): the wrapper gives every attempt of the same node in the same run the same key, so the service, or our own record, can tell it is the same request.
- **A success after a retry only shows in the server log**, not in the run record. Run records are saved since #104, so an `attempts` field can be added to each node's record. For the demo, a REAction that keeps failing shows the retries in the run record.
- **Every error is retried**, even one that will happen again, such as a refused token. A node will be able to mark an error as final, so it is not retried.
- **No timeout on one attempt yet.** A service that never answers holds its run. A timeout per attempt can go in the same wrapper.
- With the defaults, a REAction that keeps failing takes about 15 seconds more before its run fails (5 s then 10 s of waiting). The hook scheduler does not wait for runs, so the other workflows are not delayed.
