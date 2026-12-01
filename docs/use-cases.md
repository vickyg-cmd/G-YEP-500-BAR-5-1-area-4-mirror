# Use cases: what AREA does for its users

Date: 30/11/2026. Owner: kamal999A. It answers the planning review: "no Actions and REActions, can't showcase documented use cases for services, therefore no workflows that save real time or effort". It lists our five services, their Actions and REActions, and the workflows a user builds with them, with the time each one saves.

Status words: **on main** is merged; **Final** is planned for the Final delivery.

## Who uses it

A student or a developer who works with a to-do list (Todoist), code (GitHub), files (Dropbox) and notes (Notion). Every week they copy the same information from one tool to another: an assigned issue becomes a task, an invoice in a folder becomes a reminder, a meeting note becomes a file. Each copy takes one or two minutes, and some are forgotten. AREA does these copies on its own, from the server, even when no page is open.

## The services, their Actions and REActions

An **Action** starts a workflow. A **REAction** is a step the workflow runs. The values an Action or a REAction publishes can be used by the next steps, written `{{ node.key }}`. The names and keys come from the one agreed list, [services.md](../planning/services.md) (#119).

| Service | Id | Kind | What it does | Publishes | Status |
|---|---|---|---|---|---|
| Timer | `timer.every_minutes` | Action | every N minutes | `fired_at`, `weekday` | on main |
| Timer | `timer.daily_at` | Action | every day at a given time (UTC) | `fired_at`, `weekday` | on main |
| Todoist | `todoist.task_completed` | Action | a task is completed | `task_id`, `content` | Final |
| Todoist | `todoist.create_task` | REAction | create a task, with a due date in words | `task_id`, `url` | on main (#105) |
| Todoist | `todoist.close_task` | REAction | mark a task as done | — | on main (#105) |
| GitHub | `github.issue_assigned` | Action | an issue is assigned to me | `repo`, `number`, `title`, `url`, `labels`, `author` | Final |
| GitHub | `github.review_requested` | Action | a review is requested from me | `repo`, `number`, `title`, `url`, `author` | Final |
| GitHub | `github.comment_issue` | REAction | comment on an issue | `comment_url` | Final |
| GitHub | `github.create_issue` | REAction | create an issue | `number`, `url` | Final |
| Dropbox | `dropbox.new_file` | Action | a new file appears in a folder | `file_id`, `name`, `path` | Final |
| Dropbox | `dropbox.upload_text` | REAction | upload a text file | `path` | Final |
| Notion | `notion.new_row` | Action | a new row in a database | `row_id`, `title` | Final |
| Notion | `notion.add_row` | REAction | add a row to a database | `row_id`, `url` | Final |

That is 5 services and 13 nodes: 7 Actions and 6 REActions, 3 more than the minimum of 10. 4 are on main. An id of a Final node can still change if the API of its service requires it, and then it changes in services.md first.

## The workflows

Each estimate counts the manual steps the workflow replaces, at about 30 seconds per step (open the tool, find the item, copy, paste, save). They are estimates, not measures.

### 1. Plan the week, every morning

- **When:** every day at 07:00 (`timer.daily_at`).
- **Only if** `{{ trigger.weekday }}` is equal to `Monday`:
  - **then** create the task "Plan the week" in Todoist, due today;
  - **otherwise** create the task "Plan the day ({{ trigger.weekday }})", due today.
- **What it saves:** opening Todoist and writing the same task every morning: 2 steps, 5 days a week, about **5 minutes a week**, and the planning is never forgotten.
- **Status:** works on main.

### 2. A bug assigned to me is triaged at once (the Final workflow)

- **When:** an issue is assigned to me (`github.issue_assigned`).
- **Only if** `{{ trigger.labels }}` contains `bug`:
  - **then** create the Todoist task "Fix {{ trigger.repo }}#{{ trigger.number }}: {{ trigger.title }}", comment "I am on it" on the issue, add a row with `{{ trigger.url }}` to the Notion bug log, and upload a note `bug-{{ trigger.number }}.md` to Dropbox;
  - **otherwise** create the Todoist task "Read {{ trigger.title }}".
- **What it saves:** copying the number, the title and the link into three tools, then answering on GitHub: about 8 steps per bug, **4 minutes per bug**. With 10 bugs a week: about **40 minutes a week**. The author also sees at once that someone is on it.
- **Status:** Final (GitHub, Notion, Dropbox).

### 3. A review request is never missed

- **When:** a review is requested from me (`github.review_requested`).
- **Then:** create the Todoist task "Review {{ trigger.repo }}#{{ trigger.number }}: {{ trigger.title }}", due today.
- **What it saves:** watching GitHub's notifications for review requests. 2 steps per request, about **1 minute**, and no pull request waits for days.
- **Status:** Final (GitHub).

### 4. An invoice in a folder becomes a reminder

- **When:** a new file appears in the Dropbox folder `/Invoices` (`dropbox.new_file`).
- **Then:** create the Todoist task "Pay {{ trigger.name }}", due "in 3 days", then add a row to the Notion database "Expenses" with `{{ trigger.name }}` and `{{ trigger.path }}`.
- **What it saves:** 6 steps per invoice, about **3 minutes**, and no late payment because an invoice was not seen.
- **Status:** Final (Dropbox, Notion).

### 5. Meeting notes are kept as files

- **When:** a new row is added to the Notion database "Meetings" (`notion.new_row`).
- **Then:** upload a text file to Dropbox `/Meetings` with `{{ trigger.title }}`.
- **What it saves:** 4 steps per meeting, about **2 minutes**, and a copy of every meeting outside Notion.
- **Status:** Final (Notion, Dropbox).

### 6. A finished task is logged

- **When:** a task is completed in Todoist (`todoist.task_completed`).
- **Then:** add a row with `{{ trigger.content }}` to the Notion database "Done".
- **What it saves:** 3 steps per task, about **1.5 minutes**, and a log of the week's work for the team meeting, written by nobody.
- **Status:** Final (Todoist, Notion).

### 7. A daily to-do from the issues

- **When:** every day at 08:30 (`timer.daily_at`).
- **Then:** create the Todoist task "Read the new GitHub issues", due today.
- **What it saves:** a reminder the user would otherwise set by hand. Small alone, but it shows that the Timer needs no account: only the Todoist step does.
- **Status:** works on main.

## What the demo shows

Workflow 1 waits for a time of day and runs one REAction per run, so the MVP demo uses the workflow of services.md, built to be shown: two REActions passing a value.

- **When:** every minute (`timer.every_minutes`, `minutes` = 1).
- **Only if** `{{ trigger.weekday }}` contains `day`, which is true every day:
  - **then** create the Todoist task "Demo for {{ trigger.weekday }}" (`reaction_1`), then close it with `task_id` = `{{ reaction_1.task_id }}`.

The demo builds it in the web builder, from the trigger to the review screen, and saves it. Within a minute its run shows the Timer fired, the condition true, the task created then closed, and every value each step received and produced.

## Limits

- At the MVP, the Todoist steps use one personal token from the environment, so all workflows act on the same Todoist account. Each user connects their own account with OAuth2 in the Final.
- The Timer works in UTC: a user in Paris writes 06:00 to get 07:00 in winter.
