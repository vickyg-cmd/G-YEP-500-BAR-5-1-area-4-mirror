# Spike: Go + net/http

Date: 14 November 2026. Go version: `go version` → `go1.27.4 windows/amd64`. I had never built anything in Go before.

## Target

Common target, same for the four spikes:

- server listening on port 8080
- `GET /ping` answers with the exact body `{"status":"ok"}`
- port read from the `PORT` environment variable

Extra target, a mini AREA (I am proposing the same one to the team so the four spikes stay comparable):

- `POST /areas` creates an AREA: Action "every N seconds" → REAction "write a message to the server log"
- `GET /areas` lists the saved AREAs
- a hook fires the REAction in the background, with no client open
- bad input is refused with `400` and a clear error

## Timebox

60 minutes, from 11:48 to 12:48. The target is small but includes setup and reading docs: 60 minutes is enough to finish if things go well, and short enough to show where a language is harder.

## Where I was when time ran out

Time did not run out. Everything was done and checked by 12:20, 32 minutes after the start.

| Step | Done at |
|---|---|
| `/ping` answering with curl | 11:51 |
| tests for `/ping` passing | 12:08 |
| measurements | 12:12 |
| mini AREA written and its tests passing | 12:19 |
| mini AREA option comparisons and end-to-end run with curl | 12:20 |

## Common target: /ping

```
$ PORT=8080 go run .
2026/11/14 11:51:44 listening on port 8080

$ curl http://localhost:8080/ping
{"status":"ok"}
```

| Choice | Options tried | Observed | Picked |
|---|---|---|---|
| Accept only GET | route pattern `"GET /ping"` / pattern `"/ping"` with a manual method check | `curl -X POST` gives `405 Method Not Allowed` with both. The pattern also sends `Allow: GET, HEAD` and needs 4 lines less | route pattern |
| Write the body | fixed text / `json.Marshal` / `json.NewEncoder` | `curl -s ... \| xxd`: fixed text and `Marshal` send 15 bytes, `NewEncoder` sends 16 (adds a newline) | fixed text, the body never changes |
| `PORT` not set | no check / stop with an error | with no check the server starts with no error on a port I did not choose. With the check it prints `PORT environment variable is not set` and exits with code 1 | stop with an error |

One more thing I saw with `curl -i`: Go sends `Content-Type: text/plain` by default, so I set `application/json` by hand.

## Extra target: mini AREA

The code is in `area/`, one file per piece: `area.go` (what an AREA is and when it is valid), `store.go` (saved AREAs, in memory), `hook.go` (the timer), `reaction.go` (writing to the log), `routes.go` (the two HTTP routes).

```
$ curl -X POST http://localhost:8080/areas -d '{"every_seconds":2,"message":"drink water"}'
{"id":1,"every_seconds":2,"message":"drink water"}                  HTTP 201

$ curl -X POST http://localhost:8080/areas -d '{"every_seconds":0,"message":"too fast"}'
{"error":"every_seconds must be at least 1"}                        HTTP 400

$ curl http://localhost:8080/areas
[{"id":1,"every_seconds":2,"message":"drink water"}]                HTTP 200
```

Then I closed every client and waited 7 seconds. The server log:

```
2026/11/14 12:19:35 listening on port 8080
2026/11/14 12:19:37 area 1 fired: drink water
2026/11/14 12:19:39 area 1 fired: drink water
2026/11/14 12:19:41 area 1 fired: drink water
```

The hook fired every 2 seconds on its own. In Go this needed `go` + `time.NewTicker`, both in the standard library.

When I repeated the demo from Windows PowerShell, `curl.exe -d '{\"every_seconds\":2,\"message\":\"drink water\"}'` was cut at the space: the server received `{"every_seconds":2,"message":"drink` and answered `{"error":"unexpected EOF"}`. My next request, sent with `Invoke-RestMethod -Method Post -Uri http://localhost:8080/areas -Body '{"every_seconds":2,"message":"drink water"}'`, came back with `id 1`, so the broken one was refused and not saved. `TestRefusedAreaIsNotSaved` now repeats this check.

| Choice | Options tried | Observed | Picked |
|---|---|---|---|
| Reading the JSON sent by the client | lenient (default) / strict (`DisallowUnknownFields`) | misspelled field `every_second`: lenient answers `every_seconds must be at least 1`, which hides the real mistake. Strict answers `json: unknown field "every_second"`. Extra field `colour`: lenient accepts it silently (`201`), strict refuses it (`400`) | strict, the client sees its real mistake |
| Saving AREAs when requests arrive at the same time | store with a lock (`sync.Mutex`) / without a lock | 1000 saves at the same time, test run 5 times (`go test -count=5 -run TestStoreKeepsEveryAreaWhenSavedAtTheSameTime ./area`). With the lock: 1000 every time. Without: 978, 799, 893, 798, 762 | with the lock, without it AREAs are lost |

The lock result matters for AREA: the server handles every request in parallel by default, so shared data must be protected. Go does not warn about it at compile time. The race detector (`go test -race`) needs a C compiler that is not installed on my machine, so I showed the problem with the counting test instead.

Limits I know about and did not fix, because they are outside the spike:

- AREAs live in memory, a restart loses them all.
- An AREA cannot be stopped or deleted: its hook runs until the server stops.
- A timer cannot fire twice for the same event, so the "same occurrence treated as a new event" problem from the subject is not tested here. A real service hook (new mail, new file) would need to remember what it has already seen.

## Automated tests

Standard library only (`testing`, `net/http/httptest`). 11 tests, all passing:

```
$ go test -v ./...
--- PASS: TestPingAnswersWithExactBody
--- PASS: TestPingRefusesPostRequests
--- PASS: TestUnknownRouteIsNotFound
--- PASS: TestPortIsReadFromEnvironment
--- PASS: TestMissingPortIsAnError
ok  	area/spikes/go	0.693s
--- PASS: TestCreateAreaSavesItWithAnID
--- PASS: TestCreateAreaRejectsBadInput
--- PASS: TestRefusedAreaIsNotSaved
--- PASS: TestListAreasReturnsSavedAreas
--- PASS: TestHookFiresReactionWithoutAnyClient (1.00s)
--- PASS: TestStoreKeepsEveryAreaWhenSavedAtTheSameTime
ok  	area/spikes/go/area	1.780s
```

`TestCreateAreaRejectsBadInput` covers six failure cases: interval below one second, empty message, misspelled field, interval written as text, body that is not JSON, JSON cut in the middle.

`gofmt -l .` lists nothing and `go vet ./...` reports nothing.

## Measurements

Taken on my machine (Windows 11, amd64) with the mini AREA included. Each number has the command that produced it, so my teammates can run the same on their spikes.

| What | Result | Command |
|---|---|---|
| Build time | 1.9 s | `time go build -o gospike.exe .` |
| Size of the built program | 9.91 MB (9,908,736 bytes), one file, nothing else to install to run it | `stat -c %s gospike.exe` |
| Memory used while waiting | 8,024 K | `tasklist /FI "IMAGENAME eq gospike.exe"` |
| External dependencies | 0 | `go list -m all` lists only `area/spikes/go` |
| Lines of code | 52 `main.go`, 122 `area/`, 181 tests | `wc -l main.go area/*.go main_test.go` |

Not measured: requests per second under load, and the size of a Docker image.

## What consumed the most minutes

Comparing options, not writing code. Most of the time went into reading the `net/http` documentation and running each option to see what it really does: how a route pattern limits the method, which way of writing the body gives the exact bytes, how the server behaves when `PORT` is missing, what the JSON reader does with a wrong field, and what happens to shared data without a lock.

## What I would need to go further

- Learn more of the language itself (types, error handling with `if err != nil`, packages) before building larger features, since this was my first Go program.
- Try what AREA needs and this spike did not touch: a database instead of memory, OAuth2 with a real service, a hook that remembers already seen events, serving an OpenAPI description. `net/http` alone does not give the last three, so each would mean choosing and testing a library.
- Install a C compiler to use `go test -race`, the official tool for finding shared-data problems.
