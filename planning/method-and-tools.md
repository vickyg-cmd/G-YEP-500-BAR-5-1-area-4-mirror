# Method and tools

Status: **proposed**, to confirm by the whole team. Date: 16/11/2026.

## Method: Kanban with WIP limits, inside the subject's milestones

We work from one shared **GitHub Projects** board. Each task of [project-wbs.md](project-wbs.md) is a GitHub issue, assigned to its owner, that moves through **Backlog → Ready → Doing → Review → Done**, with a **Blocked** column for anything waiting on someone else. The milestones (Plan 16/11, MVP 01/12, Final 03/01) are our only fixed dates; we do not add sprints on top of them.

### Why Kanban, for this project

- **Our schedule has no buffer before the MVP.** The critical path in [project-wbs.md](project-wbs.md) shows 27 of the 29 MVP tasks with 0 days of slack. We need to see a stuck task the day it gets stuck. A WIP limit does that: when a column is full, nobody starts something new, and the team unblocks what is already there.
- **The deadlines are already fixed by the subject.** Scrum would add sprints, planning and review meetings around dates we cannot move anyway.
- **We are four students with different schedules.** Most of our coordination during the Plan week was written (Teams messages and pull request reviews), not meetings.

### Alternatives we did not choose, for this project

| Method | Why not here |
|---|---|
| Scrum | sprint ceremonies cost time a 4-person student team does not have, and our milestones already act as sprint ends |
| V-model or PRINCE2 | plan-first methods. The subject expects the plan to change at the MVP when evidence invalidates it |
| No method | 18 pull requests were merged between 14/11 and 16/11. Without a shared board, the only way to know who works on what is to ask in the chat |

This is a reasoned choice, not a measured one: we have not run the project under Scrum to compare. We check it at the MVP (see the end of this file).

### WIP limits

| Column | Limit | Why |
|---|---|---|
| Doing | 1 issue per person | the WBS gives each person one task at a time; two issues in Doing means one of them is not progressing |
| Review | 4 issues | one open pull request per person. If Review is full, we review before writing anything new |
| Blocked | no limit | but every blocked issue names who or what it waits for, and is raised in the team chat the same day |

## How a task moves

1. Take one of your issues from Ready, check that you are assigned, move it to Doing.
2. Create the branch from an up-to-date `main`, named `<issue number>-<short name>`.
3. Several small commits, split by kind of work: code, tests, documentation.
4. A pull request with `Closes #<issue>`, reviewed by at least one other member. Move the issue to Review.
5. The issue is Done when its tests pass, CI is green, and the pull request is reviewed and merged. Merging closes the issue through `Closes #<issue>`. This is the same definition of done as in [project-wbs.md](project-wbs.md).

## Tools

For each need: the options we compared, why we chose one for this project, and whether the choice is already proven by the Plan week or still has to be checked.

### Tasks and board

| Option | For our project |
|---|---|
| **GitHub Issues + GitHub Projects** | the issues already exist (23, with labels and a milestone). A pull request with `Closes #<issue>` closes its issue when merged, and the board shows the linked pull request, with no copying by hand. No extra account |
| Trello | a second place to keep up to date: the status of a card has to be copied by hand from the pull request, and the two drift apart |
| Jira | made for larger teams, with configuration time and its own accounts. It only connects to GitHub through an extra app |

**Chosen: GitHub Issues and GitHub Projects.** Issues are proven: we used them during the Plan week. The board is set up as the GitHub project "AREA — G-YEP-500". We check at the MVP that every issue in Doing has an assignee and every closed issue has its pull request.

### Code and review

| Option | For our project |
|---|---|
| **One branch and one pull request per task, one review before merging** | someone else reads every change before it reaches `main`, and the pull request keeps the discussion next to the code |
| Pushing directly to `main` | faster, but nobody checks the change, and two people can break each other's work |

**Chosen: branches and pull requests, proven.** 18 pull requests were merged between 14/11 and 16/11, by two different members. Two commits still went directly to `main`, so we wanted to turn on **branch protection** on `main`. We cannot: only an administrator of the repository can, and we have write access only. So the team follows this **rule for `main`**:

- nobody pushes to `main`;
- every change goes through a pull request;
- one other member reviews and approves it before it is merged;
- once CI exists, it is merged only when CI is green.

GitHub does not enforce the rule, so each reviewer checks it before merging. Check: every change on `main` since this rule has its approved pull request.

### Automated checks (CI)

| Option | For our project |
|---|---|
| **GitHub Actions** | runs where our code already is, on every pull request, with the result shown on the pull request itself. Nothing to install or host |
| Jenkins | needs its own server, installed, hosted and kept up to date by us. The machine of the Stack B spike already runs one, which shows it is a service of its own |
| GitLab CI | would mean moving the repository away from GitHub |

**Chosen: GitHub Actions, not proven yet.** It is set up in task M05 (18/11), with lint, tests and build. Check: a pull request with a failing test shows a red check, and we do not merge it.

### Team discussion

**Chosen: Microsoft Teams, proven.** We already use it: the matrix criteria, the weights and the survey were agreed there. A second chat (Discord, WhatsApp) would split the discussion in two. **Rule:** a decision taken in the chat is written into the repository, as we did for the criteria ([template.md](../docs/decision/matrixes/template.md)) and the matrix comparison ([comparison.md](../docs/decision/matrixes/comparison.md)). The evaluator reads the repository, not our chat.

### Documents

| Option | For our project |
|---|---|
| **Markdown files in the repository** | reviewed in pull requests like code, versioned with the code they describe, and links between files work |
| Google Docs or Notion | easy to edit together, but a change is not reviewed before it counts, and its history lives outside the project |

**Chosen: Markdown in the repository, proven.** Every Plan document is a Markdown file reviewed through a pull request.

### Planning

| Option | For our project |
|---|---|
| **A Markdown table with durations, predecessors, owners and dates** | reviewed like the rest, and the critical path is written next to it |
| A Gantt tool (GanttProject, MS Project) | draws the schedule, but its files cannot be reviewed in a pull request |
| The board alone | shows what is in progress, but not which task waits for which |

**Chosen: Markdown, proven.** [project-wbs.md](project-wbs.md) holds the tasks and the critical path, [moscow-v2.md](moscow-v2.md) the priorities. The board shows today; the WBS shows the order.

## Practices

### We follow

| Practice | Why |
|---|---|
| one task, one branch, one pull request | a reviewer reads one change at a time, and the history says why each change was made |
| small commits, split into code, tests and documentation | each commit can be read on its own, and a broken step is easy to find |
| at least one review before merging | someone else checks every change before it reaches `main` |
| every branch starts from an up-to-date `main` | a branch started from another branch carries its commits into the wrong pull request |
| secrets only in `.env`, never committed; `.env.example` lists every setting | a pushed password stays in the history even after it is deleted. Done in every stack spike |
| decisions from the chat written into the repository | the repository is what the evaluator reads, and the chat history gets lost |

### We avoid

| Practice | Why |
|---|---|
| pushing directly to `main` | the change is never reviewed. Our rule for `main` forbids it |
| `git add .` | it can add `.env` or `node_modules` by mistake. We add files by name |
| force-pushing a branch others use | it rewrites history that someone else has already built on |
| one pull request for several tasks | it cannot be reviewed properly, and one problem blocks everything in it |
| two tools for the same job | the board and another tracker would show two different truths |

## What we will check at the MVP (01/12)

- Did the Doing limit hold? How many issues were in Doing at the same time, at most.
- How long a pull request waited for a review, on average. If it is more than one day, Review becomes our bottleneck and we change the rule.
- How many blocked issues there were, and how long each stayed blocked.
- The checks above: no direct push to `main`, no pull request merged without an approval or with a red CI, and every closed issue has its pull request.

If the numbers show the method or a tool does not fit, we change it at the MVP and write down why.
