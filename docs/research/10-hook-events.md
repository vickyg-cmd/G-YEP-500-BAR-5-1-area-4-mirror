# Research 10: how a hook avoids handling the same event twice, even after a restart

Issue #62 (Timer service and hook scheduler). Date: 29/11/2026. Owner: kamal999A. Status: **decided**. This answers my architecture question in [`architecture-questions.md`](../decision/architecture-questions.md). It affects ENG-RETRY (#69 and the Final), which needs the same "already done" record.

## Question

The subject says hooks "must avoid treating the same occurrence as a new event indefinitely", and that how events are "identified, scheduled and persisted" must be documented and defended. If a hook sees the same new mail twice, its REActions run twice: two messages sent, two files created.

Three choices:

1. **How an event is recognised** as already handled.
2. **When it is recorded**: before its run starts, or after it ends.
3. **How the hooks are scheduled**, with no client open.

## Options

### Recognising an event

| Option | Idea | For us |
|---|---|---|
| A. Last position seen | each workflow keeps the date or id of the last event, and asks for newer ones | Francisco found on 28/11 that Notion rounds creation times down to the minute: two pages created in the same minute have the same date, so one is missed or handled twice. It also needs every service to give a reliable order |
| **B. One record per handled event** | each handled event is stored with its id: `(workflow, event id)`. A second insert of the same pair is refused | works for every service whose events have an id. The node interface (#61) already asks every Action for an id that "must always be the same for the same event" |
| C. Webhooks | the service calls us instead of us asking | needs a public address, which our Docker Compose stack does not have, and the Timer has nothing to call us. Services can also send the same webhook twice, so B is still needed |

### When to record

| Option | If the server stops in the middle of a run |
|---|---|
| **Record, then run** | the event is not started again: it runs **at most once** |
| Run, then record | the event is started again: its REActions that already ran run twice, **at least once** |

### Scheduling

| Option | Idea | For us |
|---|---|---|
| **D. One loop** | every 30 seconds, list the enabled workflows and ask each Action for its events | one place to read, nothing to create or cancel when a workflow is enabled, disabled or saved |
| E. One timer per workflow | what the Stack A spike did | each enable, disable and restart must create or cancel the right timer, and it only fits the Timer, not a mailbox |
| F. A job queue (BullMQ and Redis) | jobs stored outside the server | one more container, and it is ENG-ASYNC, which we did not select |

## Experiment

```sh
cd server
npx vitest run test/hooks test/nodes/timer.spec.ts --reporter=verbose
```

[`hook-scheduler.spec.ts`](../../server/test/hooks/hook-scheduler.spec.ts) runs the real scheduler and the real engine with a fake Action, whose events the test chooses, and a fake REAction that counts how many times it starts. A "restart" is a second scheduler, created with either the same store of handled events or a new empty one. To stop "in the middle of a run", the REAction never finishes.

Windows 11, Node 22.17.0, 29/11/2026. Full output in [`result.txt`](10-hook-events/result.txt).

| Case | Times the workflow started |
|---|---|
| a new event, then the next check | 1 |
| a second, different event | 1 more |
| restart in the middle of a run, handled events kept | **1** |
| restart in the middle of a run, handled events lost | **2** |
| two servers checking at the same moment, one shared store | 1 |
| one Action fails (its service is down) | the other workflows still start |

## What it shows

- **Remembering each event by its id is enough** to start an event once, also across a restart. The fourth line is the bug this research is about: without the store, the same event runs again after every restart.
- **The check and the record must be one step.** `recordIfNew()` answers "new" to only one caller, so two checks at the same time cannot both start the event. In PostgreSQL this is one `INSERT … ON CONFLICT DO NOTHING` on a primary key `(workflow_id, occurrence_id)`, not a `SELECT` then an `INSERT`. My Go spike showed what happens otherwise: 1000 saves at the same moment without a lock kept only 762 to 978.
- **The Timer needs no memory of its own.** Its event id is the time it should fire: `timer.every_minutes` gives the start of the current period, `timer.daily_at` gives today at that time. The store does the rest.

## Decision

- **B. One record per handled event**, `recordIfNew(workflow id, event id)`.
- **Record, then run**: an event starts at most once. I prefer a run that has to be replayed to two invoices booked or two messages sent. Replaying is ENG-RETRY's job.
- **D. One loop every 30 seconds** over the enabled workflows. The loop does not wait for a run to finish, so a slow service cannot hold back the other workflows. A check that is still running skips the next one.

We do not take a "last position" cursor for this project, because Notion's dates are not precise enough to tell two events apart. We do not take webhooks or a job queue for the MVP: they need a public address or one more container, and a stored event id is needed in both cases anyway.

## Limits

- **The store is in memory until the database (#89) is merged.** The experiment shows the behaviour with a kept store, but a real restart of the server empties it today. Next step: a `handled_events` table with the primary key above, behind the same interface.
- **An event recorded but whose run was cut** is not started again by itself. The run record (#67) will show it as unfinished, and ENG-RETRY replays it.
- **Up to 30 seconds late.** A timer at 09:00 fires between 09:00:00 and 09:00:30.
- **Missed periods are not replayed.** If the server is stopped for an hour, `timer.every_minutes` fires once for the current period, not for every missed one. `timer.daily_at` still fires if the server is back within the hour after the time.
- **Times are in UTC.** A user in Paris writes `07:00` to get 08:00 in winter.
- **The table grows** with one row per event. Old rows can be deleted once the service can no longer return those events: a retention to set with SEC-GDPR.
