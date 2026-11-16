# Method and tools

Status: **proposed**, to confirm by the whole team. Date: 16/11/2026.

## Method: Kanban with WIP limits, inside the subject's milestones

We work from one shared **GitHub Projects** board. Each task of [project-wbs.md](project-wbs.md) is a GitHub issue, assigned to its owner, that moves through **To do → Doing → Review → Done**, with a **Blocked** column for anything waiting on someone else. The milestones (Plan 16/11, MVP 01/12, Final 05/01) are our only fixed dates; we do not add sprints on top of them.

### Why Kanban, for this project

- **Our schedule has no buffer before the MVP.** The critical path in [project-wbs.md](project-wbs.md) shows 27 of the 29 MVP tasks with 0 days of slack. We need to see a stuck task the day it gets stuck. A WIP limit does that: when a column is full, nobody starts something new, and the team unblocks what is already there.
- **The deadlines are already fixed by the subject.** Scrum would add sprints, planning and review meetings around dates we cannot move anyway.
- **We are four students with different schedules.** Most of our coordination during the Plan week was written (Teams messages and pull request reviews), not meetings.

### Alternatives we did not choose, for this project

| Method | Why not here |
|---|---|
| Scrum | sprint ceremonies cost time a 4-person student team does not have, and our milestones already act as sprint ends |
| V-model or PRINCE2 | plan-first methods. The subject expects the plan to change at the MVP when evidence invalidates it |
| No method | 16 pull requests were merged in three days during the Plan week. Without a shared board, the only way to know who works on what is to ask in the chat |

This is a reasoned choice, not a measured one: we have not run the project under Scrum to compare. We check it at the MVP (see the end of this file).

### WIP limits

| Column | Limit | Why |
|---|---|---|
| Doing | 1 issue per person | the WBS gives each person one task at a time; two issues in Doing means one of them is not progressing |
| Review | 4 issues | one open pull request per person. If Review is full, we review before writing anything new |
| Blocked | no limit | but every blocked issue names who or what it waits for, and is raised in the team chat the same day |

## How a task moves

1. Take an issue from To do, assign yourself, move it to Doing.
2. One branch per task, named `<issue number>-<short name>`.
3. Several small commits, split by kind of work: code, tests, documentation.
4. A pull request with `Closes #<issue>`, reviewed by at least one other member. Move the issue to Review.
5. The issue is Done when its tests pass, CI is green, and the pull request is reviewed and merged. Merging closes the issue through `Closes #<issue>`. This is the same definition of done as in [project-wbs.md](project-wbs.md).

The board, the issues, the code and the reviews are all in GitHub, so every issue on the board links to its pull request, and the assignee shows who works on what.

## Tools

| Need | Tool | Already used during the Plan week |
|---|---|---|
| Tasks: who works on what, and whether it is done | GitHub Issues, one per task, with an assignee, a label and a milestone | 23 issues with labels (Spikes, stack decision, planning, architecture decisions record) and a milestone |
| Board | GitHub Projects, with the columns To do, Doing, Review, Done and Blocked | to set up for the MVP phase (17/11), with one issue per task of the WBS |
| Code and review | Git branches and GitHub pull requests | 16 pull requests merged (#24 to #39), merged by two different members. All commits but two went through a pull request |
| Automated checks | GitHub Actions: lint, tests, build on every pull request | not yet, planned as task M05 (18/11) |
| Team discussion | Microsoft Teams | the matrix criteria, the weights and the survey were agreed there |
| Documents | Markdown files in the repository | every Plan document, so each change is reviewed like code |
| Planning | `project-wbs.md` with its critical path, `moscow-v2.md` for priorities | written during the Plan week |

## What we will check at the MVP (01/12)

- Did the Doing limit hold? How many issues were in Doing at the same time, at most.
- How long a pull request waited for a review, on average. If it is more than one day, Review becomes our bottleneck and we change the rule.
- How many blocked issues there were, and how long each stayed blocked.

If the numbers show the method does not fit, we change it at the MVP and write down why.
