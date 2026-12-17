# Services, Actions and REActions

Task P11, issue #52. Status: **the five services are agreed** by the four members (29–30/11). This is the one list of names: other documents follow it. For what is not built yet, an id can still change if the API of the service requires it, and then it changes here first.

## What the subject asks

With 4 members (`M = 4`):

| Rule | Needed | This list |
|---|---|---|
| Services `S ≥ 1 + M` | 5 | **5**: the Timer and 4 services with OAuth2 |
| At least half of them through OAuth2 | 3 | **4** |
| Actions + REActions `A + R ≥ 2M + 2` | 10 | **13** (7 Actions, 6 REActions), so 3 can fail |
| Each service offers at least two components | 2 | 2 to 4 |

The value of a service is the real use case it enables, not its presence in a count. Each line below says what it saves its user.

## The five services

| # | Service | OAuth2 | Tasks in [project-wbs.md](project-wbs.md) | Why this one |
|---|---|---|---|---|
| 0 | **Timer** | no, nothing to log in to | MVP, FIN-16b | the one trigger that needs no third party: the MVP workflow and the demo can always run |
| 1 | **Todoist** | yes (the MVP uses one personal token) | MVP, FIN-16a | a to-do list is where the other services' events end up as work to do |
| 2 | **GitHub** | yes | FIN-13a, FIN-13b | the team uses it every day, so it is the service we will test most |
| 3 | **Dropbox** | yes | FIN-14a, FIN-14b | storing a document is one of the subject's own examples |
| 4 | **Notion** | yes | FIN-15a, FIN-15b | a database page is where a team keeps a log of what happened |

## Actions and REActions

Each Action publishes keys that later nodes can reference, such as `{{ trigger.title }}`. The keys are declared per node type and checked when a workflow is saved.

**On main** means the node is in the server and listed in `about.json`. **Final** means it is planned.

### Timer (no OAuth2)

| Id | Kind | Name | Published keys | Use case | Status |
|---|---|---|---|---|---|
| `timer.every_minutes` | Action | Every N minutes | `fired_at`, `weekday` | repeat something at a fixed rhythm | on main |
| `timer.daily_at` | Action | Every day at a given time (UTC) | `fired_at`, `weekday` | a morning routine, a weekly reminder | on main |

### Todoist (OAuth2)

| Id | Kind | Name | Published keys | Use case | Status |
|---|---|---|---|---|---|
| `todoist.task_completed` | Action | A task is completed | `task_id`, `content` | tell the team something is done | Final |
| `todoist.create_task` | REAction | Create a task | `task_id`, `url` | turn an event into work to do | on main |
| `todoist.close_task` | REAction | Mark a task as done | none | close the task once the work it stood for is done | on main |

### GitHub (OAuth2)

| Id | Kind | Name | Published keys | Use case |
|---|---|---|---|---|
| `github.issue_assigned` | Action | An issue is assigned to me | `repo`, `number`, `title`, `url`, `labels`, `author` | start the triage of the issue the moment I get it |
| `github.review_requested` | Action | A review is requested from me | `repo`, `number`, `title`, `url`, `author` | never miss a pull request waiting for me |
| `github.comment_issue` | REAction | Comment on an issue | `comment_url` | tell the author that someone is on it |
| `github.create_issue` | REAction | Create an issue | `number`, `url` | open a follow-up, such as a missing test |

### Dropbox (OAuth2)

| Id | Kind | Name | Published keys | Use case |
|---|---|---|---|---|
| `dropbox.new_file` | Action | A new file appears in a folder | `file_id`, `name`, `path` | react to a document dropped by someone else |
| `dropbox.upload_text` | REAction | Upload a text file | `path` | keep a note or a report as a file |

### Notion (OAuth2)

| Id | Kind | Name | Published keys | Use case |
|---|---|---|---|---|
| `notion.new_row` | Action | A new row in a database | `row_id`, `title` | react to something the team logs |
| `notion.add_row` | REAction | Add a row to a database | `row_id`, `url` | keep a log of what the product did |

Totals: Timer 2, Todoist 3, GitHub 4, Dropbox 2, Notion 2 = **13** (7 Actions and 6 REActions). All are in the server except `todoist.task_completed`.

## Two workflows to demonstrate

### MVP workflow: a trigger, a condition and two reactions

Uses the two Todoist REActions, and one value passed from a node to the next.

1. **Trigger:** `timer.every_minutes`, every minute, so it can be shown live.
2. **Condition:** `{{ trigger.weekday }}` contains `day`, which is true every day. It shows the condition without waiting for a given day.
3. **If yes:** `todoist.create_task` "Demo for {{ trigger.weekday }}", then `todoist.close_task` on `{{ reaction_1.task_id }}`.

It proves the chain works. It is built to be shown, not to save time: the useful workflows are the other ones, such as the daily planning task with `timer.daily_at`.

### Final workflow: four reactions on four services (F16)

Triage a bug assigned to me, in one step.

1. **Trigger:** `github.issue_assigned`.
2. **Condition:** `{{ trigger.labels }}` contains `bug`.
3. **If yes, four reactions:**
   - `todoist.create_task` "Fix {{ trigger.repo }}#{{ trigger.number }}: {{ trigger.title }}"
   - `github.comment_issue` "I am on it"
   - `notion.add_row` in the bug log, with `{{ trigger.url }}`
   - `dropbox.upload_text` a note `bug-{{ trigger.number }}.md`
4. **If no:** `todoist.create_task` "Read {{ trigger.title }}".

Why it is useful: four things I would do by hand every time a bug lands on me, done before I have opened the issue.

## Open points

- **Apps:** FranciscooGarciaa registers the four OAuth2 apps (FIN-01). The four services give a free app and let us revoke tokens (checked by FranciscooGarciaa).
- **Dropbox:** in development mode, other users have to be enabled on the app.
- **Notion:** `created_time` is rounded to the minute, so `notion.new_row` remembers the ids it has already handled, not only a date. It looks at the rows of the last 7 days, and waits until a row has a title.
- **New events:** each Action gives each event an id that stays the same, so it is not handled twice (see [research 10](../docs/research/10-hook-events.md)).
- **Google services (Gmail, Calendar, Drive) are not in this proposal.** Their sensitive scopes need an app review, and, as far as I know, an app in test mode has refresh tokens that expire after a few days, which would break a hook that runs unattended. To check before anyone chooses one.
- **Where this list lives in the product:** the server declares these nodes in one registry, and the discovery endpoint (`about.json`) is built from it, so the clients show them without a second hard-coded list (ENG-EXT).
