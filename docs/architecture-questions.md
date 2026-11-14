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

## FranciscooGarciaa

_To write._
