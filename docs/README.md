# Documentation

Everything that is not code. The code of each part is documented next to it: [`server/README.md`](../server/README.md) and [`web/README.md`](../web/README.md).

| Folder or file | What | Start with |
|---|---|---|
| [`architecture.md`](architecture.md) | the parts, how a workflow runs and fails, what we store, the known limits | this file |
| [`use-cases.md`](use-cases.md) | the workflows a user can build, and the time they save | |
| [`adr/`](adr/) | one page per decision: context, options, decision, consequences | [0004 workflow model](adr/0004-workflow-model.md), [0005 authentication](adr/0005-authentication.md) |
| [`research/`](research/) | the experiments behind the decisions. Each `NN-topic.md` has a folder `NN-topic/` with the experiment and its `result.txt` | |
| [`secrets.md`](secrets.md) | the rules for secrets, the secret scan and the log check | |
| [`decision/`](decision/) | how we chose the stack: each member's matrix, their comparison, the recommendation | [`RECOMMENDATION.md`](decision/RECOMMENDATION.md) |
| [`planning/`](planning/) | the plan (WBS), its MVP update, the feature selection, the services, the method | [`project-wbs.md`](planning/project-wbs.md) |
| [`spikes/`](spikes/) | the three stack prototypes we timed before choosing, and their comparison | [`DISTANCE.md`](spikes/DISTANCE.md) |

## Where a decision comes from

A choice goes **research → ADR → code**. For example, the session token:

1. [`research/02-session-token.md`](research/02-session-token.md) compares a JWT with an opaque token, and [`research/02-session-token/result.txt`](research/02-session-token/result.txt) is what the experiment printed.
2. [`adr/0005-authentication.md`](adr/0005-authentication.md) records the decision.
3. [`server/src/auth/`](../server/src/auth/) is the code, and [`server/test/auth.spec.ts`](../server/test/auth.spec.ts) its tests.
