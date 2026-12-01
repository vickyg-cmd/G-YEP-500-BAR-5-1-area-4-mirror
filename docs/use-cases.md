# Use cases: what AREA does for its users

Date: 30/11/2026. Owner: kamal999A. It answers the planning review: "no Actions and REActions, can't showcase documented use cases for services, therefore no workflows that save real time or effort". It lists our five services, their Actions and REActions, and the workflows a user builds with them, with the time each one saves.

Status words: **on main** is merged; **Final** is planned for the Final delivery.

## Who uses it

A student or a developer who works with a to-do list (Todoist), code (GitHub), files (Dropbox) and notes (Notion). Every week they copy the same information from one tool to another: an issue becomes a task, an invoice in a folder becomes a reminder, a meeting note becomes a file. Each copy takes one or two minutes, and some are forgotten. AREA does these copies on its own, from the server, even when no page is open.

## The services, their Actions and REActions

An **Action** starts a workflow. A **REAction** is a step the workflow runs. The values an Action or a REAction publishes can be used by the next steps, written `{{ node.key }}`.

| Service | Action (starts a workflow) | Publishes | REAction (a step) | Publishes | Status |
|---|---|---|---|---|---|
| Timer | `timer.every_minutes`: every N minutes | `fired_at`, `weekday` | — | | on main |
| Timer | `timer.daily_at`: every day at HH:MM (UTC) | `fired_at`, `weekday` | — | | on main |
| Todoist | — | | `todoist.create_task`: create a task, with a due date in words | `task_id`, `url` | on main (#105) |
| Todoist | — | | `todoist.close_task`: mark a task as done | — | on main (#105) |
| GitHub | `github.new_issue`: a new issue in a repository | `number`, `title`, `url`, `labels` | `github.comment_issue`: comment on an issue | `comment_url` | Final |
| Dropbox | `dropbox.new_file`: a new file in a folder | `name`, `path`, `link` | `dropbox.save_text`: save a text as a file | `path` | Final |
| Notion | `notion.new_page`: a new page in a database | `title`, `url` | `notion.create_page`: create a page in a database | `url` | Final |

That is 5 services, 5 Actions and 5 REActions: 10, exactly the minimum, so we plan one or two spare ones. The names of the Final ones are our plan; each is checked against the real API of its service when it is built.

## The workflows

Each estimate counts the manual steps the workflow replaces, at about 30 seconds per step (open the tool, find the item, copy, paste, save). They are estimates, not measures.

### 1. Plan the week, every morning

- **When:** every day at 07:00 (`timer.daily_at`).
- **Only if** `{{ trigger.weekday }}` is equal to `Monday`:
  - **then** create the task "Plan the week" in Todoist, due today;
  - **otherwise** create the task "Plan the day ({{ trigger.weekday }})", due today.
- **What it saves:** opening Todoist and writing the same task every morning: 2 steps, 5 days a week, about **5 minutes a week**, and the planning is never forgotten.
- **Status:** works on main.

### 2. A new bug becomes a task

- **When:** a new issue is opened in our repository (`github.new_issue`).
- **Only if** `{{ trigger.labels }}` contains `bug`:
  - **then** create the Todoist task "Fix #{{ trigger.number }}: {{ trigger.title }}", due tomorrow, then comment on the issue "Added to the to-do list: {{ reaction_1.url }}".
- **What it saves:** copying the number, the title and the link, then answering on GitHub: 5 steps per bug, about **2.5 minutes per bug**. With 10 bugs a week: about **25 minutes a week**. The reporter also sees at once that the bug is taken.
- **Status:** Final (GitHub).

### 3. An invoice in a folder becomes a reminder

- **When:** a new file arrives in the Dropbox folder `/Invoices` (`dropbox.new_file`).
- **Then:** create the Todoist task "Pay {{ trigger.name }}", due "in 3 days", then a page in the Notion database "Expenses" titled `{{ trigger.name }}`, with the link to the file.
- **What it saves:** 6 steps per invoice, about **3 minutes**, and no late payment because an invoice was not seen.
- **Status:** Final (Dropbox, Notion).

### 4. Meeting notes are kept as files

- **When:** a new page is created in the Notion database "Meetings" (`notion.new_page`).
- **Then:** save a text file in Dropbox `/Meetings` with the title and the link of the page.
- **What it saves:** 4 steps per meeting, about **2 minutes**, and a copy of every meeting outside Notion.
- **Status:** Final (Dropbox, Notion).

### 5. A daily to-do from the issues

- **When:** every day at 08:30 (`timer.daily_at`).
- **Then:** create the Todoist task "Read the new GitHub issues", due today.
- **What it saves:** a reminder the user would otherwise set by hand. Small alone, but it shows that the Timer needs no account: only the Todoist step does.
- **Status:** works on main.

## What the demo shows

Workflow 1 waits for a time of day and runs one REAction per run, so the MVP demo uses a shorter one that shows two REActions passing a value:

- **When:** every minute (`timer.every_minutes`, `minutes` = 1).
- **Only if** `{{ trigger.weekday }}` contains `day`, which is true every day:
  - **then** create the Todoist task "AREA demo on {{ trigger.weekday }}" (`reaction_1`), then close it with `task_id` = `{{ reaction_1.task_id }}`.

The demo builds it in the web builder, from the trigger to the review screen, and saves it. Within a minute its run shows the Timer fired, the condition true, the task created then closed, and every value each step received and produced.

## Limits

- At the MVP, the Todoist steps use one personal token from the environment, so all workflows act on the same Todoist account. Each user connects their own account with OAuth2 in the Final.
- The Timer works in UTC: a user in Paris writes 06:00 to get 07:00 in winter.
