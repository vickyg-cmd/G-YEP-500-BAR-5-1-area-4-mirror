# Research 03: how a workflow is stored, one row per node or one JSONB document

Issue #63 (workflow model and save-time validation). Date: 25/11/2026. Owner: FranciscooGarciaa. Status: **decided**.

## Question

A workflow is a trigger, a chain of reactions, and at most one condition with two branches. The subject requires that "structural validity is checked when the workflow is saved". How do we store it in PostgreSQL ([ADR 0003](../adr/0003-database.md)): one row per node, or the whole workflow as one JSONB document?

It matters because:
- **ADR 0003 chose PostgreSQL** so that the database refuses broken data even if our code has a bug. Does that still hold for workflows?
- **ENG-ADMIN** must find "AREA depending on a disabled service", and **SYS-OBS** must find "which AREA fails most". Both ask "which workflows use node type X".
- The subject says the data model "must not encode four as a structural maximum".

## Options

| Option | Idea |
|---|---|
| **Rows** | a `workflows` table, and a `workflow_nodes` table with one row per node: its `kind` (trigger, reaction, condition), `branch` (main, then, else) and `position` |
| **JSONB** | a `workflows` table with a `definition` column holding the whole workflow as one JSON document |

Both use `ON DELETE CASCADE` from the user, for SEC-GDPR.

## Experiment

```sh
cd docs/research/03-workflow-storage
export RESEARCH_DB_PASSWORD=any-local-value
docker compose up -d --wait
npm install
npm start
docker compose down
```

[`experiment.mjs`](03-workflow-storage/experiment.mjs) runs against a throw-away PostgreSQL 17. It:

1. inserts the same broken workflows into both models **directly**, as if our validation code had a bug, and records what the database refuses on its own;
2. times the save of one workflow with 1, 4, 20 and 200 reactions;
3. creates 10 000 workflows and asks "which workflows use `slack.post`", which only appears inside a condition branch;
4. deletes the user.

The rows model carries the rules that SQL can express without custom functions:
- `CHECK` on `kind` and `branch`;
- the trigger is always `main`, position 0;
- a condition only sits in `main`, so it can never be nested;
- partial unique indexes allow one trigger and one condition per workflow;
- `UNIQUE (workflow_id, branch, position)`.

The JSONB model gets the checks JSONB allows: `trigger` must be an object, `steps` an array.

## Result

Apple M3 Pro, Node 26.13.1, PostgreSQL 17 in Docker, 25/11/2026. Full output in [`result.txt`](03-workflow-storage/result.txt).

**1. Broken workflows, inserted without our validation code**

| Broken workflow | Rows | JSONB |
|---|---|---|
| (control) a valid workflow | accepted | accepted |
| two triggers | refused | refused |
| two conditions | **refused** | accepted |
| a condition nested inside a branch | **refused** | accepted |
| an unknown node kind | **refused** | accepted |
| two nodes at the same place | **refused** | — |
| a node of a workflow that does not exist | **refused** | — |
| nodes in a branch but no condition | accepted | accepted |
| a reaction after the condition in the main chain | accepted | accepted |

The rows model refuses 6 of the 8 broken workflows by itself, and the JSONB model 1. The last two rules involve several rows at once ("there is a condition before this branch", "the condition is the last node of the main chain"). Plain SQL constraints cannot express them, so in both models only our code checks them.

**2. Saving one workflow** (one transaction, median of 300)

| Reactions | Rows | JSONB |
|---|---|---|
| 1 | 1.567 ms | 1.137 ms |
| 4 | 1.622 ms | 1.145 ms |
| 20 | 1.778 ms | 1.163 ms |
| 200 | 3.559 ms | 1.269 ms |

The rows model inserts the workflow, then all its nodes in **one** `INSERT`. Both stay under 4 ms, even at 200 reactions: neither model limits the number of reactions.

**3. "Which workflows use `slack.post`?"** over 10 000 workflows of 6 nodes. 100 workflows use it, always inside a branch. Median of 50.

| Query | Found | Time |
|---|---|---|
| rows: `WHERE type = 'slack.post'`, with an index | **100** | **0.557 ms** |
| JSONB: containment `@>` on the top-level steps, the usual indexed query | **0**, wrong | 3.664 ms |
| JSONB: jsonpath `$.**` at any depth | 100 | 27.681 ms |

The usual indexed JSONB query **silently misses** the nodes inside branches. The correct one is 50 times slower than the rows query, and must be written knowing the shape of the document.

**4. Deleting the user** leaves 0 workflows, 0 nodes and 0 JSONB workflows in both models.

## Decision

**One row per node**: `workflows` and `workflow_nodes`, with the constraints above, saved in one transaction.

1. **It is the reason we chose PostgreSQL.** The database refuses 6 of 8 broken workflows even if our validation has a bug. With JSONB it refuses 1, and we are back to the MongoDB situation from my Stack C spike, where only our code checks the data.
2. **Admin and observability queries are simple and correct.** Finding the workflows of a service is one indexed `WHERE`. With JSONB, the usual query gave a wrong answer without any error.
3. **Every node has its own id.** Run records (#67, SYS-OBS) can point to the node that ran, with a foreign key. Inside a JSONB document, a node has no id the database knows.
4. **The cost is small.** Saving is 0.4 to 2.3 ms slower, and we write a few more lines of code to turn rows back into a workflow.

We do not take JSONB for this project. It is a good fit when the shape changes often and nobody queries inside it. Our shape is fixed by the subject, and two features query inside it.

## What only the code checks

These rules are tested in the validator (#63, research 04), not in SQL:
- branch nodes require a condition;
- the condition is the last node of `main`, because branches end the workflow;
- positions have no gaps (0, 1, 2…);
- the empty-branch rule;
- every `{{ node.key }}` points to a key declared by an earlier node.

We could move some of them into the database with a trigger function. We keep them in TypeScript so they are tested in milliseconds and give the user a precise error.

## Limits

- One laptop, the database on the same machine. Absolute times will differ in Docker Compose, but the gaps should hold.
- 10 000 workflows is far more than we will have. At our size, even the slow JSONB query is fast enough: the argument is correctness and checks, not speed.
- The JSONB model only got the checks plain SQL allows. A custom PL/pgSQL function could check more, but it is code too, in a language nobody on the team has used.
