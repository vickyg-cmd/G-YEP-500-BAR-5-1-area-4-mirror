# Distance travelled by the three stack spikes

The three stacks were tested with the same [protocol](PROTOCOL.md): five tests in order, one 60-minute timebox. Sources: [Stack A](stack-a/SPIKE.md), [Stack B](stack-b/SPIKE.md), [Stack C](stack-c/SPIKE.md).

## Our definition of distance

**Distance = the number of protocol tests demonstrated within the timebox.** A test counts as demonstrated only when its result was seen working, run and observed: a curl answer, a log line, a page in a browser, a screen on a device or emulator. Code that only builds does not count.

Why this definition:

- **The five tests are a thin slice of AREA itself**: the server, the database, a hook, the web client and the mobile client. Reaching them shows how far we could get with each stack on the real product.
- **"It builds" is not "it works".** Stack A's mobile app built for iPhone but was never run, and we cannot claim it works on a phone.
- **Not time.** The three runs were on three different machines (Windows, Linux, macOS), and each stack's setup before the clock was very different: Stack B installed the Flutter and Android toolchain, several GB, before starting. Minutes are reported below, but they do not decide the distance.
- **Not lines of code.** They measure effort, not progress.

When two stacks reach the same distance, the evidence quality separates them: exact timings and automated tests make a result reproducible.

## The three runs

| | Stack A | Stack B | Stack C |
|---|---|---|---|
| Technologies | React, React Native, NestJS, PostgreSQL | Flutter Web, Flutter, Spring Boot, MariaDB | Vue, Kotlin, FastAPI, MongoDB |
| **Distance: tests demonstrated** | **4 of 5** | **5 of 5** | **5 of 5** |
| Not demonstrated | test 5: mobile app compiled, never run | none, but the web page was seen in a browser only after the timebox (widget tests passed within it) | none |
| Time used | 31 min, timed per test | 8 min 47 s, timed per test | about 40 min, an estimate, no time per test |
| Mobile run on | nothing | Android emulator | Android emulator |
| Automated tests | 15 server, 0 web, 0 mobile | 0 server, 2 client | 21 server, 2 web, 2 mobile |
| Setup outside the timebox | none: Node and Docker were already installed. Starting Docker Desktop took 2 min inside the timebox | Flutter SDK, Android SDK and emulator, several GB | Android SDK and emulator, a Docker DNS problem to fix |
| Machine | Windows 11 | Fedora 41 | macOS, Apple Silicon |

## What the distance tells us

- **Stacks B and C went the full distance, Stack A did not.** The gap is the mobile app: Stack A's was never run, because no phone or emulator was set up. It is the first thing to check if we choose Stack A.
- **Stack C has the best evidence**: 25 automated tests, one of which caught a mismatch between the OpenAPI description and the server. Its time is only an estimate.
- **Stack B was the fastest**, but most of its cost was paid before the clock, in setup. It has no server tests.
- **The mobile client is where every stack cost the most.** Stack A never got there, and Stack C's SPIKE.md calls the Android app "the main blocker of the run". Whatever we choose, the mobile client needs time early in the MVP.

The distance feeds one criterion of our decision matrices, Proof of concept. It is not the decision on its own: the matrices also weigh how well each stack fits AREA, its security, its ecosystem and the team's experience.
