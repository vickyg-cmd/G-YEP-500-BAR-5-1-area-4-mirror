# Research 05: what the workflow API tells about other users, and the shape of its errors

Issue #65 (workflow API). Date: 27/11/2026. Owner: FranciscooGarciaa. Status: **decided**.

## Question

Issue #65 says "a user only sees and changes their own workflows (`404` for someone else's)" and "errors are `400`, `401` or `404` with the same JSON shape". Three choices are hidden in it:

1. For another user's workflow: `403 Forbidden` or `404 Not Found`?
2. Workflow ids: auto-increment integers or random UUIDs?
3. Error shape: NestJS's default, or the standard RFC 9457 (`application/problem+json`)?

It matters because the web client (#72, #74) and the mobile client (#75) both read these answers. Each workflow also holds data that a user may consider private, such as the content of their tasks.

## Options

| Question | Option A | Option B |
|---|---|---|
| another user's workflow | **`404`, the same answer as for an id that does not exist** | `403`: "it exists, but it is not yours" |
| ids | **UUID v4: 122 random bits** | integers 1, 2, 3… |
| error shape | **NestJS's shape `{ statusCode, error, message }`, plus `errors: [{ path, message }]` for a `400`** | RFC 9457: `{ type, title, status, detail, instance }` with `Content-Type: application/problem+json` |

## Experiment

```sh
cd server && npm install && npm run build
PORT=8080 WEB_CLIENT_ADDRESS=http://localhost:5173 node dist/main.js &
cd ../docs/research/05-api-errors
SERVER=http://localhost:8080 node experiment.mjs
```

[`experiment.mjs`](05-api-errors/experiment.mjs) has no dependency and runs against the real server. It creates two users, Ana and Bob, and Ana creates one workflow. Then:

1. Bob asks 200 times for Ana's workflow and 200 times for a random id. Both answers are compared: status, body and time. Bob then tries to disable Ana's workflow.
2. Bob makes 2000 random id guesses.
3. It sends 11 broken requests, covering every route and every error status, and checks the shape of each error body.

## Result

Apple M3 Pro, Node 26.13.1, server in memory (before the database, #56), 27/11/2026. Full output in [`result.txt`](05-api-errors/result.txt).

**1. Bob cannot tell that Ana's workflow exists**

| | Ana's workflow | An id that does not exist |
|---|---|---|
| status | 404 | 404 |
| body | `{"message":"Workflow not found",…}` | the same, byte for byte, in all 200 pairs |
| median time | 0.22 ms | 0.22 ms |

Bob's `PATCH` on Ana's workflow also answers `404`, and the workflow stays enabled for Ana.

With `403`, one request is enough to learn that an id exists, and that is all an attacker needs before trying another weakness. `404` gives nothing away.

**2. Ids cannot be guessed**

2000 random guesses found 0 workflows. A UUID v4 has 122 random bits, so the chance that one guess hits one of a million workflows is about 1 in 5·10³⁰. With integers, Bob's own id minus 1 is someone else's workflow. The `404` would still protect it, but the number would tell how many workflows the service has.

An id that is not a UUID (`/workflows/1`) is a `400 The id is not a UUID`, with `path: "id"`.

**3. One error shape, 11 of 11**

| Status | Cases | `errors` with the field |
|---|---|---|
| 400 | email already used, short password, unknown field, broken workflow, id not a UUID | yes: `email`, `password`, `isAdmin`, `definition.trigger.id`…, `id` |
| 400 | body that is not JSON | no: no field to point at |
| 401 | wrong password, no token, bad token | — |
| 404 | workflow not found, unknown route | — |

**What the experiment changed.** On the first run, "email already used" and "id not a UUID" were `400` without `errors`. The register form (#72) must show each error next to its field, so both now name their field. A test checks each one.

## Decision

1. **`404` for another user's workflow**, with the same body as for an id that does not exist. The repository only searches among the user's own workflows (`findWorkflowOfOwner`), so the two cases cannot differ by mistake.
2. **UUID v4 ids.** PostgreSQL generates them (`gen_random_uuid()`) when the database arrives (#56).
3. **NestJS's error shape, plus `errors: [{ path, message }]`** for every `400` caused by a field.
   - For us, both clients are written by the team, and both only need to read `message` and `errors`.
   - RFC 9457 is the better choice for a public API used by strangers. Here it would need a custom exception filter to replace every error NestJS produces, including those of the framework itself (unknown route, body that is not JSON), and it says nothing about errors per field: we would add `errors` anyway.
   - We can switch later without changing the clients' logic. The OpenAPI description (#76) documents the shape as `ErrorResponse`.

## Limits

- The times are measured with the data in memory. With PostgreSQL, both requests make the same indexed query (`id` and owner), so they should stay equal. We measure again once #56 is merged.
- The `404` hides the workflow from Bob, not from the server's logs. Logs are covered by SEC-GDPR.
- 2000 guesses only show that guessing is not easy; the mathematics shows how hard it is.
- RFC 9457 was compared on paper, not implemented.
