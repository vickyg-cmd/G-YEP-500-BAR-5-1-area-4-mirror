# ADR 0001 — Front-end: React for the web, React Native with Expo for Android

Issue #21. Date: 16/11/2026. Owner: kamal999A. Status: **accepted** on 16/11, follows [`decision/RECOMMENDATION.md`](../../decision/RECOMMENDATION.md).

## Context

AREA has two clients, built by different members in parallel with the server:

- **a web client**, the only place where workflows are built (the builder), with the services page, the workflow list and, from our features, the administration area (ENG-ADMIN), "export my data" and "delete my account" (SEC-GDPR) and the run views (SYS-OBS);
- **an Android client**, which lists, enables and disables workflows and shows what they did. The user types the server address in the app. No builder.

What the subject requires from both:

- **WCAG AA**, with an audit report stating what was measured, with which tool, on which screens;
- **two languages** on the whole main flow, from registration to the creation of an AREA;
- the catalogue of Services, Actions and REActions read from the server, not hard-coded (also ENG-EXT);
- an **installable Android app** produced by the Docker Compose stack.

We tested three front-end pairs, one in each spike, with the same two tests: a web page showing the server status and the saved AREAs, and a mobile app where the user types the server address and checks the server.

## Options

| | React + React Native with Expo (Stack A) | Flutter Web + Flutter (Stack B) | Vue + Kotlin (Stack C) |
|---|---|---|---|
| Codebases for the two clients | 2, same language (TypeScript) | **1** (Dart) | 2, two languages (TypeScript, Kotlin) |
| Same language as the recommended server (NestJS) | yes | no | web only |
| Web page rendered as | HTML | **drawn on a canvas** | HTML |
| WCAG AA in the spike | not audited | not tested: "the main unknown of this stack" (Stack B spike) | not audited; real `<label>`, `aria-live` status, Compose live region |
| Web page seen in a browser | yes | yes, after the timebox | yes |
| Mobile app run | **no**: only the iPhone bundle was built | yes, on an Android emulator | yes, on an Android emulator |
| Client tests written in the spike | 0 | 2 widget tests | 2 web, 2 mobile |
| Trivy, client dependencies | web 0, mobile 1 MEDIUM (`minimatch`, in the Expo tooling) | 0 | web 0, 0 in the libraries packed in the app |
| Packages | web 28, mobile 453 | 36 | web 81, 89 libraries in the app |
| Team survey, before the spikes | React and React Native shipped by three members | Flutter Web shipped by one member, Flutter tried by all four | Vue and Kotlin shipped by one member |

## Decision

**React for the web client, built with Vite. React Native with Expo for the Android client. TypeScript in both.**

1. **WCAG AA has a known path.** React renders HTML: screen readers and accessibility checkers read it like any web page, and our audit can use standard web tools. Flutter Web draws on a canvas, and whether it can meet WCAG AA is AlecBeausoleil's architecture question, still open. If the answer were no, we would learn it late and rewrite the whole web client.
2. **One language from the server to both clients.** The types of our API requests and answers can be shared between NestJS, the web client and the mobile client, and every member can review every client. Stack C needs Vue and Kotlin, so every screen of the main flow, its translations and its accessibility audit would be done twice, in two languages.
3. **The team already knows it.** React and React Native were shipped by three of the four members before the spikes. Vue and Kotlin were shipped by one, so most of Stack C's client experience would rest on one person.

We do not take Flutter for this project, even though one codebase for web and mobile is a real saving and its app ran on an emulator, because WCAG AA on the web client is required and unproven. We do not take Vue and Kotlin for this project because two client languages double the work on screens, translations and audits for a team of four.

## Consequences

What we must do, from the spike limits:

- **Run the Expo app on an Android phone or emulator** against the server, in the first MVP week (task M12), before writing any mobile screen. The spike only built the iPhone bundle. If the app cannot reach the server, the fallback is React Native without Expo, or Flutter for the mobile client only, as `RECOMMENDATION.md` says.
- **Check that Docker Compose can produce the installable Android app with Expo**, during M12 as well. The spike did not try it, and the subject requires it.
- **Watch the mobile dependencies.** Expo brought 453 packages (352 MB) and the only Trivy finding of the stack. SEC-DEPS sets the threshold on the libraries shipped in the app, not on the build tools.
- **Write client tests from the start.** The Stack A spike had none on the web or the mobile side.

What this decision does not settle:

- **The form of the builder** (canvas, list of steps, form-based wizard). The subject leaves it free but asks us to justify it: a later ADR, before the builder task (M18).
- **The translation library and the accessibility audit tools**, chosen before the first screens of the main flow.

Cost we accept: **two client codebases.** Unlike Flutter, no screen is shared between the web and the mobile client: every mobile screen is written on its own, and only the TypeScript types and the calls to the server are shared. The mobile client has no builder, which keeps this cost smaller, but it is still more screens to write, translate and audit than with one codebase.
