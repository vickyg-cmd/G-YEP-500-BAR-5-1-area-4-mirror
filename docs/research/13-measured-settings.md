# Research 13: the hook and retry settings, measured

Date: 01/12/2026. Owner: kamal999A. Status: **decided**.

## Question

Four settings decide how the server checks Actions and retries REActions. Until now their default values came from reasoning only ([research 10](10-hook-events.md), [research 11](11-retries.md)):

| Setting | Default before | Chosen by |
|---|---|---|
| `HOOK_ACTION_TIMEOUT_IN_SECONDS` | 10 | reasoning |
| `HOOK_CHECK_INTERVAL_IN_SECONDS` | 30 | reasoning |
| `RETRY_MAX_ATTEMPTS` | 3 | reasoning |
| `RETRY_FIRST_DELAY_IN_SECONDS` | 1 | reasoning |

This research measures several values of each one with a script, against goals written **before** the script ran, and keeps the best.

## Goals, set before measuring

| Setting | Goal |
|---|---|
| Action timeout | No normal answer is cut: at least 3 times the slowest p99 answer time of our services. Then as short as possible, because the check asks the Actions one after another, so a hung service holds every workflow after it. |
| Check interval | A check of 50 enabled workflows ends before the next check starts. 10 workflows of one user on one service use at most 50 % of that service's hourly limit, so the REActions and the clients keep the other half. Then the shortest delay. |
| Retries | An outage of 10 s (a service restarting, a load balancer switching) is recovered. A service that never comes back fails the run within 30 s, the check interval, so the run's record is final before the next check. Then the fewest calls to a service in trouble, then the shortest failure. |

## Method

`node 13-measured-settings/experiment.mjs`, no dependency. It prints [result.txt](13-measured-settings/result.txt). It was run twice: [result-second-run.txt](13-measured-settings/result-second-run.txt) gives the same four values.

1. **Answer times.** 25 calls to each of our Final services, one after another, without a token: GitHub (a public issue list), Todoist, Notion and Dropbox. An answer without a token goes through the same network, TLS and server as a real one.
2. **Timeout.** Each candidate (2, 5, 10, 30 s) against the measured times: how many calls it would cut, and how long a check of 50 workflows lasts if every Action hangs.
3. **Interval.** A real loop of fake Actions, awaited one after another like `hook-scheduler.ts`, each waiting a measured answer time, for 10, 25, 50 and 100 workflows. Then each candidate (5, 10, 15, 30, 60 s) against the hourly limits: GitHub 5000 requests per user ([GitHub docs](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)) and Todoist 1000 per 15 minutes per user (only third-party pages give this number; Todoist's own page does not show it).
4. **Retries.** A local HTTP service answers 503 during an outage, then 200. The script calls it with the same rule as `retry-policy.ts` (each wait twice the one before) for 2 to 5 attempts and first delays of 1, 2, 3 and 5 s, with outages of 2, 5, 10, 20 and 60 s, and a service that never comes back. One simulated second lasts 100 ms. With 20 ms, the time of the HTTP calls themselves changed the results near a boundary, so the two first runs disagreed.

## Results

### Answer times (first run)

| Service | p50 | p95 | p99 |
|---|---|---|---|
| GitHub | 34 ms | 44 ms | 221 ms |
| Todoist | 329 ms | 389 ms | 398 ms |
| Notion | 224 ms | 396 ms | 750 ms |
| Dropbox | 123 ms | 140 ms | 191 ms |

### Timeout

| Timeout | Normal calls cut | Check of 50 hung Actions | Goal |
|---|---|---|---|
| 2 s | 0 of 100 | 100 s | no, under 3 × 750 ms |
| **5 s** | 0 of 100 | 250 s | **yes, the shortest** |
| 10 s (before) | 0 of 100 | 500 s | yes |
| 30 s | 0 of 100 | 1500 s | yes |

### Interval

| Workflows in one check | 10 | 25 | 50 | 100 |
|---|---|---|---|---|
| Check lasts | 1.8 s | 4.7 s | 8.8 s | 18.5 s |

| Interval | Calls per hour per workflow | GitHub share, 10 workflows | Todoist share | Mean delay of an event | Goal |
|---|---|---|---|---|---|
| 5 s | 720 | 144 % | 180 % | 2.5 s | no, the check of 50 takes 8.8 s |
| 10 s | 360 | 72 % | 90 % | 5 s | no, over the limit share |
| 15 s | 240 | 48 % | 60 % | 7.5 s | no, Todoist over 50 % |
| **30 s** (before) | 120 | 24 % | 30 % | 15 s | **yes, the shortest** |
| 60 s | 60 | 12 % | 15 % | 30 s | yes |

### Retries

| Attempts | First delay | Recovers 10 s | Never back: fails after | Calls | Goal |
|---|---|---|---|---|---|
| 3 (before) | 1 s | no | 3 s | 3 | no |
| 3 | 3 s | no | 9 s | 3 | no |
| **3** | **5 s** | yes | 15 s | 3 | **yes, the fewest calls** |
| 4 | 2 s | yes | 14 s | 4 | yes |
| 4 | 3 s | yes | 21 s | 4 | yes |
| 5 | 1 s | yes | 15 s | 5 | yes |
| 5 | 2 s | yes | 30 s | 5 | no, over 30 s by a few ms |

Every row is in result.txt.

## Decision

| Setting | Before | After | Why |
|---|---|---|---|
| `HOOK_ACTION_TIMEOUT_IN_SECONDS` | 10 | **5** | the slowest p99 is 750 ms, so 5 s cuts no normal answer, and a hung service holds the check half as long |
| `HOOK_CHECK_INTERVAL_IN_SECONDS` | 30 | **30** | the shortest interval that keeps 10 workflows under half of GitHub's and Todoist's limits, and fits a check of 50 workflows |
| `RETRY_MAX_ATTEMPTS` | 3 | **3** | 3 attempts are enough when the waits are longer |
| `RETRY_FIRST_DELAY_IN_SECONDS` | 1 | **5** | with 1 s, the last attempt comes 3 s after the first, so an outage of 5 s already fails the run. With 5 s (waits of 5 then 10 s), an outage of 10 s is recovered with the same 3 calls, and a dead service still fails within 15 s |

The defaults change in `retry-policy.ts`, `hook-settings.ts` and `.env.example`, after the MVP defense, so the version tested for the defense stays as it is.

## Limits

- **25 calls per service, from one place, on one day.** The p99 of 25 calls is the slowest call. The margin of 3 covers part of that. The script can be run again at any time, and the values change only if the goals give another answer.
- **Calls without a token** measure the network and the service's front door, not the work of a real request such as listing issues. A real request is slower: the margin of 3 is there for that.
- **GitHub allows 60 calls per hour without a token.** Our four runs used about 100, so some GitHub answers in result.txt are fast 403s. It does not change the choice: Notion has the slowest p99 (750 ms), and an earlier run with only 200 answers from GitHub gave 844 ms, which still leads to 5 s.
- **Rate-limit answers (429) are not covered.** Notion can ask to wait up to 60 s, and GitHub at least a minute for its secondary limits. Retries of a few seconds do not help there. Following the service's `Retry-After` is part of ENG-RETRY in the Final.
- **The check is sequential.** At about 0.19 s per Action, a 30 s interval fits about 150 workflows. Above that, checks are skipped and events are late. Checking several workflows at once is planned with the real services in the Final.
