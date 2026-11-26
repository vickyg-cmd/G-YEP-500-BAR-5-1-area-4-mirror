# Research 04: checking a workflow when it is saved, and keeping key paths safe

Issue #63 (workflow model and save-time validation). Date: 26/11/2026. Owner: FranciscooGarciaa. Status: **prototype tested**. It moves into `server/` in #63, once #55 and #61 are merged.

## Question

The subject asks for three things:
- "Structural validity is checked when the workflow is saved."
- "References outside that declaration are rejected when the workflow is saved."
- "Substitution replaces data only and never evaluates user-supplied code."

How do we check this, and how do we **prove** that the checks work, beyond "the tests pass"?

It matters because the evaluator will try to save broken workflows live. A key path such as `{{ trigger.subject }}` is user text that reaches the server, so it is an attack surface.

## Options

**Where the rules live**

| Option | Idea |
|---|---|
| **A pure function** `validateWorkflow(json, catalogue)` | no NestJS and no database: it takes the raw request body and the node catalogue, and returns every error with its path |
| class-validator decorators on DTO classes | the NestJS default. Good for field types, but the rules here span several nodes ("this placeholder points to a node that runs earlier") |
| SQL constraints only | [research 03](03-workflow-storage.md) showed that they catch 6 of 8 broken shapes, but not the rules spanning several rows, and they say nothing about key paths |

**Key path syntax**

| Option | Idea |
|---|---|
| **A closed grammar** `{{ <id>.<key> }}`, lowercase ASCII, checked by a regular expression | nothing is ever evaluated |
| A template engine (Handlebars, Nunjucks, Lodash `template`) | more features (filters, loops), but they evaluate expressions. Template engines have a history of prototype-pollution and code-execution bugs |
| JSONPath or JavaScript-like paths | brackets and deep paths reach any property, `__proto__` included |

## Decision

1. **A pure function, plus the SQL constraints of research 03.** The function gives the user precise errors in milliseconds. The database is the second safety net if the function has a bug.
2. **A closed grammar for key paths**, one level deep: `{{ node_id.key }}`. It is enough for the subject's examples (`{{ trigger.subject }}`, `{{ node_2.file_id }}`).
3. **The shape of the JSON enforces the structure:**

   ```json
   {
     "trigger":   { "id": "trigger", "type": "gmail.new_mail", "params": {} },
     "steps":     [ { "id": "save_mail", "type": "drive.store", "params": { "name": "{{ trigger.subject }}.txt" } } ],
     "condition": { "left": "trigger.subject", "operator": "contains", "right": "invoice",
                    "then": [ ...reactions ], "else": [ ...reactions ] }
   }
   ```

   - There is one optional `condition`, after the steps, so the chain is linear.
   - A branch only holds reactions, so a condition cannot be nested.
   - Nothing comes after the branches, so they end the workflow and never merge.
   - No array has a maximum length.

## The rules, as decided

| Rule | Decision |
|---|---|
| empty branch | **one** empty branch is valid: the condition works as a filter, e.g. "only if the subject contains invoice". **Two** empty branches are refused, because the condition would do nothing |
| at least one reaction | yes, in the steps or in a branch |
| trigger id | always `trigger`, as in the subject's example |
| other ids | `[a-z][a-z0-9_]*`, at most 32 characters, unique in the whole workflow |
| what a node can read | the trigger, and the nodes **before it on its own path**. A branch never reads the other branch. The condition reads the trigger and the main steps |
| condition | `<key path> equals\|contains <literal>`. The literal holds no placeholder |
| params | only those the node type declares, each a string. Required ones must be present |
| unknown fields | refused everywhere, `__proto__` included |
| missing value at runtime (proposed to #64) | the node does not run, and the run records which paths were missing. See `substitute.ts` |
| limit | a literal `{{` or `}}` cannot be written in a parameter |

## Experiment

```sh
cd docs/research/04-workflow-validation
npm install
npm test            # 117 tests
npm run coverage    # line and branch coverage
npm run mutation    # Stryker: are the tests able to catch bugs?
npm run bench       # validation time by size, written to bench/result.txt
```

Files:
- [`src/validate-workflow.ts`](04-workflow-validation/src/validate-workflow.ts): the validator.
- [`src/key-path.ts`](04-workflow-validation/src/key-path.ts): the grammar.
- [`src/substitute.ts`](04-workflow-validation/src/substitute.ts): runtime substitution, proposed to #64.

Tests:
- [`validate-workflow.spec.ts`](04-workflow-validation/test/validate-workflow.spec.ts): one test per rule, each with a valid and an invalid case.
- [`key-path-attacks.spec.ts`](04-workflow-validation/test/key-path-attacks.spec.ts): 25 hostile placeholders, each stating what it attempts.
- [`properties.spec.ts`](04-workflow-validation/test/properties.spec.ts): fast-check generates 2000 workflows per property.

## Result

Apple M3 Pro, Node 26.13.1, 26/11/2026. Full output in [`result.txt`](04-workflow-validation/result.txt) and [`bench/result.txt`](04-workflow-validation/bench/result.txt).

**1. Tests and coverage:** 117 tests pass in 0.6 s, with 100 % of lines and 100 % of branches.

**2. Hostile placeholders, all refused at save time.** Some examples from the corpus:

| Payload | What it tries |
|---|---|
| `{{ __proto__.polluted }}`, `{{ trigger.__proto__ }}` | reach the prototype |
| `{{ constructor.constructor }}` | reach the Function constructor, then run code |
| `{{ trigger.subject \| eval }}`, `{{ trigger.subject() }}`, `{{ trigger.subject + 1 }}` | evaluate something |
| `{{ trigger['subject'] }}` | bracket access, which allows any property name |
| `{{ process.env }}`, `{{ globalthis.process }}` | read the server |
| `{{ triggеr.subject }}` with a Cyrillic `е` | look valid to a human |
| `{{ {{ trigger.subject }} }}` | get a second evaluation |

At runtime, a value is inserted **exactly as received, in one pass**. A mail subject like `{{ trigger.secret }}`, `${process.exit(1)}`, `$&` or `<script>` comes out as plain text. `trigger.constructor` is a missing value, not a function.

**3. Properties checked over 2000 generated workflows each**
- the validator never throws, whatever JSON it receives (null prototypes and strange objects included);
- every well-formed workflow is accepted, whatever its size;
- adding a nested condition to any of them makes it refused;
- making a node read a later node makes it refused.

**4. Mutation testing.** Stryker changes the code in 401 small ways ("mutants"), for example `||` into `&&` or `===` into `!==`, and runs the tests against each one. A mutant that no test catches shows a bug the tests would miss.

| Run | Mutants caught | Score |
|---|---|---|
| first run, with 105 tests and 100 % line coverage | 385 of 401 | 96.01 % |
| after adding 12 tests for the gaps it found | 396 of 401 | **98.75 %** |

The first run showed that **100 % line coverage did not mean the tests were complete**. 11 surviving mutants pointed to real gaps:
- nothing tested that a `Map`, a `Date` or a class instance is refused as a node;
- nothing tested each condition field alone inside a branch;
- nothing tested the exact error text;
- nothing tested a `right` side with only `{{` or only `}}`.

The 5 mutants left are **equivalent**: the changed code behaves exactly the same, so no test can catch them. For example, `Map.get(undefined)` already returns `undefined`, so removing the `typeof` check before it changes nothing. They are listed in `result.txt`.

**5. Validation time** (median of 200)

| Reactions | 1 | 4 | 20 | 200 | 2000 |
|---|---|---|---|---|---|
| Time | 0.008 ms | 0.009 ms | 0.026 ms | 0.206 ms | 1.982 ms |

The time grows linearly with the number of nodes. 200 reactions take 0.2 ms, so there is no reason for a maximum in the model.

## Notes on the tooling

- **Stryker 10 does not support TypeScript 7 yet.** It calls a TypeScript API (`parseConfigFileTextToJson`) that TypeScript 7 no longer exposes. The workaround in `stryker.config.json` points `tsconfigFile` to a missing file, so Stryker skips that step. Vitest does not need it.
- The Vitest 5 `bench` API changed, so the timing is a plain test with its own config (`vitest.bench.config.ts`), kept out of the normal run and of mutation testing.

## Limits

- **The catalogue is a stand-in.** The real one comes from the node registry of #61 (Alec). The validator only needs, for each node type, its `kind`, its parameters with `required`, and its published keys. If #61 uses another shape, an adapter of a few lines bridges it.
- **One level of key path.** `{{ trigger.sender.email }}` is not possible: the node publishes `sender_email` instead. This keeps the grammar closed. It can be extended if a real use case needs it.
- **The tests prove the rules we wrote.** A rule we forgot is not covered by any metric. That is why the rules table above is reviewed against the subject, line by line.
- **Missing values at runtime** belong to the engine (#64). `substitute.ts` is a proposal, tested here, not a decision for Alec.
