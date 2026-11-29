# ADR 0004 — Workflow model: its shape, where it is checked, how it is stored

Issues #63 and #65. Date: 27/11/2026. Owner: FranciscooGarciaa. Status: **proposed**, to accept by the team. Evidence: [research 03](../research/03-workflow-storage.md) and [research 04](../research/04-workflow-validation.md).

## Context

A workflow is what a user builds: one trigger (an Action), reactions, and at most one condition. The subject fixes its limits:

- a linear chain, at most one condition with two branches, no nested condition, branches that end the workflow and never merge;
- no maximum number of reactions;
- every `{{ node.key }}` points to a key an earlier node declares, "rejected when the workflow is saved";
- "substitution replaces data only and never evaluates user-supplied code".

Four other parts depend on this model: the engine (#64) runs it, the registry (#61) describes the node types, run records (#67) point to its nodes, and the web builder (#73) produces it.

## Decision

1. **The shape of the JSON makes the structure rules impossible to break.**
   ```json
   { "trigger": { "id": "trigger", "type": "…", "params": {} },
     "steps": [ …reactions… ],
     "condition": { "left": "trigger.subject", "operator": "contains", "right": "invoice",
                    "then": [ …reactions… ], "else": [ …reactions… ] } }
   ```
   One optional `condition`, after the steps, holding only reactions: a condition cannot be nested, and nothing comes after the branches.
2. **The condition is not a node type.** It is a field of the workflow, handled by the validator and the engine. The registry (#61) only holds triggers and reactions, each with its `kind`, its parameters (required or not) and its published keys. Agreed with AlecBeausoleil on 27/11.
3. **Every rule is checked at save time by a pure function**, `validateWorkflow(body, catalogue)`, without NestJS or the database. It returns every problem with its path, for example `definition.steps[1].params.message`. The rules table is in the server README.
4. **Key paths are a closed grammar**, `{{ <node id>.<key> }}`, lowercase ASCII, one level deep. Nothing is evaluated: a template engine was refused because it evaluates expressions.
5. **Stored as one row per node** (`workflows` and `workflow_nodes`) once the database (#56) is merged, so PostgreSQL also refuses broken shapes, and run records can point to a node with a foreign key. Until then, workflows are kept in memory behind `WorkflowsRepository`.

## Evidence

| Claim | Measured in |
|---|---|
| the database alone refuses 6 of 8 broken workflows with node rows, 1 of 8 with a JSONB column | research 03 |
| 117 tests, 100 % of lines and branches of the validator | research 04 |
| 25 hostile placeholders refused (`__proto__`, `constructor`, `eval`, brackets, a Cyrillic letter…) | research 04 |
| 2000 generated workflows per property: the validator never throws, accepts every well-formed one, refuses every nested condition | research 04 |
| mutation score 98.75 %: the tests catch 396 of 401 injected bugs | research 04 |
| 200 reactions validated in 0.2 ms: no reason for a maximum | research 04 |

## Alternatives not taken

| Alternative | Why not, for us |
|---|---|
| a condition as a node type | the registry and about.json would list something that is not a service's Action or REAction, and nesting would have to be refused by a rule instead of by the shape |
| class-validator decorators for the rules | good for field types, but the rules span several nodes ("this placeholder points to a node that runs earlier") |
| a JSONB column | 1 of 8 broken workflows refused by the database, and the usual query for "workflows of a service" gave a wrong answer without error (research 03) |
| a template engine (Handlebars, Nunjucks) | evaluates expressions, with a history of prototype-pollution and code-execution bugs |

## Consequences

- A user cannot write a literal `{{` or `}}` in a parameter.
- A key path is one level deep: a node publishes `sender_email`, not `sender.email`.
- What the engine does with a value missing at run time is #64's decision. `substitute()` proposes: the node does not run, and the run records which paths were missing.
- The web builder (#73) can show the validator's errors next to each field, because each error carries its path.
