# Research 07: hand-written OpenAPI decorators or the CLI plugin, and how to keep the description true

Issue #76 (OpenAPI description and contract test). Date: 27/11/2026. Owner: FranciscooGarciaa. Status: **decided**.

## Question

The OpenAPI description is the contract between the server and both clients. The Stack A spike found its limit: with NestJS, a request field only appears in the description if it has an `@ApiProperty` decorator. ADR 0002 says that `@nestjs/swagger`'s CLI plugin, which adds them automatically, "was not tested".

Should we write the decorators by hand or use the plugin? And how do we stop the description and the code from drifting apart?

It matters because a wrong description makes a client send a field the server refuses, or miss an error case. The evaluator will check the description against the real API.

## Options

| Option | Idea |
|---|---|
| **A. Hand-written decorators** | each field has its `@ApiProperty({ ... })`, with examples and descriptions |
| **B. CLI plugin** | `nest build` reads the TypeScript types and the class-validator decorators, and adds the descriptions itself |

## Experiment

```sh
cd server && npm install
cd ../docs/research/07-openapi-contract
sh run.sh
```

[`run.sh`](07-openapi-contract/run.sh) works on a copy of `server/` in a temporary folder and never changes `server/`. It builds four variants of the same server and saves the description each one serves:

| Variant | Code | Built by |
|---|---|---|
| A | as in `server/`, with the 43 hand-written `@ApiProperty` | `nest build` |
| B | the 43 `@ApiProperty` removed ([`strip-api-property.mjs`](07-openapi-contract/strip-api-property.mjs)), plugin on with its default settings | `nest build` |
| B2 | the same as B, with the plugin told to read our body and response files too | `nest build` |
| C | the same code as B2 | Vitest, the way the tests build the application |

Each build starts from scratch: `tsconfig.json` is incremental, and an unchanged file would not be compiled again. [`compare.mjs`](07-openapi-contract/compare.mjs) then counts the fields of each body and response, a few rules, and the documented error answers.

## Result

Apple M3 Pro, Node 26.13.1, `@nestjs/swagger` 12.1, 27/11/2026. Full output in [`result.txt`](07-openapi-contract/result.txt).

| | A. by hand | B. plugin, default | B2. plugin, our files | C. plugin, in Vitest |
|---|---|---|---|---|
| request fields described (of 7) | 7 | 4 | 7 | **0** |
| response fields described (of 25) | 25 | 0 | 25 | **0** |
| `password` min/max length | 8 / 128 | 8 / 128 | 8 / 128 | — |
| `email` format | email | email | email | — |
| examples (`ana@example.com`…) | yes | no | no | no |
| shape of `definition` | trigger, steps, condition | — | `{ "type": "object" }` | — |
| error answers (4xx) | 17 | 17 | 17 | 17 |

What it shows:

1. **With its default settings, the plugin only reads files named `*.dto.ts`.** Only `RegisterBody` and `LoginBody` were described. Nothing warns about the other files: their schemas are simply empty. The setting `dtoFileNameSuffix` fixes it (B2). The value `.ts`, for every file, is refused by the plugin "because it can cause unwanted behaviour".
2. **Configured, the plugin finds every field (B2) and reads class-validator rules**, such as `minLength` and the email format. It does not write examples, and a field typed `unknown` becomes a bare `object`. The workflow shape, which is the most important part for the web builder (#73), disappears.
3. **The plugin does not run in the tests (C).** It is a plugin of the TypeScript compiler, and Vitest compiles TypeScript with its own tool, without the compiler's plugins. Inside the tests, every schema is empty, so the contract test would compare the code with a description that the server never serves. The tests would need a separate build step to see the real description.
4. **The plugin does not write error answers.** It cannot know that a route throws `NotFoundException`. The 17 error answers come from `@ApiBadRequestResponse`, `@ApiUnauthorizedResponse` and `@ApiNotFoundResponse`, which all four variants keep. Issue #76 asks for exactly these answers, so they are hand-written in every case.

## Decision

**A. Hand-written decorators, checked by a contract test** ([`server/test/openapi.spec.ts`](../../server/test/openapi.spec.ts)).

1. **The tests see the same description as the server.** With the plugin, they would not (point 3), and a contract test that checks something else is worse than no test: it passes while the description is wrong.
2. **The forgotten-decorator risk is covered by the test, not by the plugin.** The test reads the routes from NestJS and the rules from class-validator, so a new route or field is checked without changing the test. It fails when a route is missing, when a validated field is not described (or the other way round), when "required" differs, or when a `401`, `400` or `404` is missing. Removing the `@ApiProperty` of `password` makes it fail: shown live at the milestone.
3. **Hand-written descriptions carry examples and the workflow shape**, which the clients' developers need, and which the plugin does not produce.
4. **From the plugin, we kept the `email` format**: it is now written by hand in `RegisterBody`.

We do not take the plugin for this project. It is a good fit for a large API with many simple DTOs, where the descriptions do not need examples and the contract is checked on the built server rather than in unit tests.

## Contract test: what it checks, and what it does not

| Checked | Not checked |
|---|---|
| every route of the code is described, and nothing else | that a real answer matches its described schema (for example, a field renamed in a response) |
| every validated body field is described, with the same "required" | the format of each field (a `uuid` described as a plain string would pass) |
| protected routes describe the token and the `401` | the examples are correct |
| routes with a body or an id describe their `400`, routes with an id their `404`, all with `ErrorResponse` | |

The left column is where the Stack A spike found errors. The right column would need every response of the e2e tests to be validated against its schema (with ajv, for example). That is the next step if a response field ever drifts.

## Limits

- One version of `@nestjs/swagger` (12.1). The `*.dto.ts` default and the refusal of `.ts` may change in other versions.
- The plugin option `introspectComments`, which turns comments into descriptions, was on, but our comments are about the code, not written for the clients, so it was not compared.
- "43 decorators" is the size of our MVP API. The plugin saves more work on a larger API.
