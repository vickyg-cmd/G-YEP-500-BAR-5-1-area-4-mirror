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

## AlecBeausoleil — Can a Flutter Web client meet WCAG AA?

### Why it matters

The subject requires both clients to meet the AA level of WCAG, and an accessibility audit report that says what was measured, with which tool, and what was left unfixed. If the web client cannot reach AA, we find out in the last weeks, when changing the client framework would mean rewriting every page.

### What I already know from my spike

- **Stack B spike:** one Flutter project built both the web page and the Android app, and both showed the same screen. That is the reason to choose Flutter: one codebase for two clients.
- Flutter Web draws the page itself instead of producing normal HTML elements. As far as I know this means a screen reader only sees what Flutter exposes, and I have not checked it yet.
- I did not test accessibility in the spike. It is the main thing my stack did not cover.

### Options to investigate

| Option | Idea | What I need to find out |
|---|---|---|
| Flutter Web for the web client | keep one codebase and fix accessibility gaps in it | can a screen reader read the page, can I reach every control with the keyboard, are the contrast and text sizes enough? |
| Flutter for mobile only | build the web client with a normal HTML framework, keep Flutter for Android | how much code do we lose by not sharing it, and is the workflow builder easier to make accessible in HTML? |
| Decide after a small audit | build the register and login pages first and audit them | how long the audit takes, and which tool gives usable results |

### How I will answer it

During the MVP, when the web client skeleton is built (task M03 in `planning/project-wbs.md`), I will audit the register and login pages with an accessibility checker and a screen reader, and try to use them with the keyboard only. I will write down every failure and whether I could fix it in Flutter. If the failures cannot be fixed, we change the web client framework at the MVP revision, before the builder exists. The result goes in my ADR on the framework (#22).

## FranciscooGarciaa

_To write._
