# Decision matrix template

Each member copies this file to `matrix-<name>.md` and fills it **alone**, before the comparison meeting (#10). Every score needs one line of proof from something we ran: the three `spikes/stack-*/SPIKE.md` files or the team survey.

Stacks compared:

| Stack | Web | Mobile | Server | Data |
|---|---|---|---|---|
| A | React | React Native | NestJS | PostgreSQL |
| B | Flutter Web | Flutter | Spring Boot | MariaDB |
| C | Vue | Kotlin | FastAPI | MongoDB |

## Criteria and weights

Status: proposed on 16/11, to confirm by the whole team before anyone scores.

| Criterion | What it measures | Weight |
|---|---|---|
| Fits the need | does the stack cover what AREA needs: database, hooks, OpenAPI, web and Android clients, WCAG AA, 2 languages | 3 |
| Proof of concept | how far the stack got in the same 60-minute timebox, and how well it was tested | 2 |
| Security | Trivy findings, input validation, what the server reveals | 2 |
| Ecosystem | libraries for what AREA needs, and how well they worked in the spike | 1 |
| Team strengths | what the team had already used, from the survey | 1 |

What a weight means:

- **3**: a bad score here could make the project fail.
- **2**: important, a bad score costs us real time.
- **1**: useful to separate two close stacks.

## Scores

From 1 to 5:

- **5**: excellent, nothing missing.
- **4**: good, small gaps.
- **3**: OK, one real risk.
- **2**: weak, several risks.
- **1**: bad, could block the project.

### Summary

Each cell: score, then score × weight, for example `4 → 12`. The weighted total is the sum of the column, maximum 45.

| Criterion | Weight | Stack A | Stack B | Stack C |
|---|---|---|---|---|
| Fits the need | ×3 | | | |
| Proof of concept | ×2 | | | |
| Security | ×2 | | | |
| Ecosystem | ×1 | | | |
| Team strengths | ×1 | | | |
| **Weighted total** | | | | |

### Proof

One section per criterion, with one line of proof per stack:

| Stack | Score | Proof |
|---|---|---|
| A | | |
| B | | |
| C | | |

## Notes

What I am unsure about, and anything that could bias my scores.
