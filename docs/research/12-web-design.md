# Research 12: how the web client is styled

Date: 30/11/2026. Owner: kamal999A. Status: **decided**.

## Question

Until now the web client had no styling at all: browser defaults. For the MVP demo it must look like a finished product, keep WCAG AA, and work in light and dark mode. Three choices:

1. **Where the styles come from**: a component library, a ready-made stylesheet, or our own.
2. **Which font and icons.**
3. **How much motion.**

The team's rule for features applies: the design must be one part that can be removed without breaking the pages.

## Options for the styles

| | A. Component library (MUI, Chakra) | B. Ready-made stylesheet (Pico.css) | **C. Our own CSS with tokens** |
|---|---|---|---|
| Change to the pages | every `button`, `input` and layout becomes a library component | none: it styles the HTML elements | a few class names and wrappers |
| Looks like | the library, recognisable at once | the stylesheet, recognisable at once | our product |
| Light and dark mode | yes | yes | yes, one set of tokens redefined for dark |
| New dependency | large, with its own accessibility to trust | small | none |
| Removing it | rewrite every page | delete one import | delete one folder and one import |
| Builder wizard, account menu, run timeline | built from its parts | to build ourselves anyway | to build ourselves |

**Decision: C.** Everything is in `web/src/design/`: `tokens.css` (colours, spacing, radius, shadows, durations), then `base`, `layout`, `controls`, `content`, `builder` and `motion`. It is connected with one line in `main.tsx`. Removing that line brings back the browser's defaults, and every page still works. Option A would tie every page to a library for the next month, and option B gives the same "default site" look we wanted to leave.

## Font and icons

- **Montserrat**, through `@fontsource-variable/montserrat`. The font files are part of our build: no call to Google Fonts, so the user's address is not sent to a third party, and the page does not depend on another service. One variable file covers every weight we use. Long texts stay at 15 px with a 1.6 line height, so Montserrat stays readable.
- **lucide-react** for icons: one consistent set, MIT licence, and only the icons we import are in the build. Every icon is `aria-hidden`, and every button keeps its text, so a screen reader reads the same as before.

## Motion

- Pages rise in when they open, lists come in one after another, alerts and new cards fade in, and buttons fill with colour on hover.
- Every duration is a token (140, 220 and 360 ms), so the whole site can be made faster or slower in one place.
- **`prefers-reduced-motion`** turns every animation and transition off.
- The dropdowns use the browser's customisable `select` where it exists (Chrome and Edge). Other browsers show their usual list. It is still a real `select`, so the keyboard, screen readers and tests do not change.

## Evidence

```sh
cd web
npm run lint
npm test
npm run build
```

| Check | Result |
|---|---|
| tests | 69 pass, with the wizard, the value buttons and the account menu |
| build | CSS 35.5 kB (6.9 kB compressed), JavaScript 304 kB (95 kB compressed) |

## Update, 01/12/2026: the page of a workflow

The first version showed each run as tables of keys and values, with the ids of the nodes (`reaction_1`, `fired_at`) and ISO dates. It was correct, but a user could not see what the workflow does or how it went without opening every run. The page now has four parts, all built from what the server already sends (`GET /workflows/:id`, its runs and `about.json`), with no new route:

| Part | What it shows |
|---|---|
| At a glance | the number of runs, the success rate with a bar, the last run ("2 minutes ago") and the average time, then the last 30 runs as green and red bars |
| How it works | the trigger, the REActions and the condition with its two branches, with the service and the name of each node from `about.json` |
| Runs | one line per run: when, how long ago, how many steps, how long it took, and its outcome. The most recent one is open |
| A run | a timeline: one card per step with its service, its name, what it received and what it produced, and the condition placed before the branch it chose. Dates are written for people, links open, empty values are left out |

- The names come from `about.json`. If it cannot be loaded, the page still works and shows the ids.
- Text is larger everywhere (body 16 px instead of 15 px) and pages are wider (72 rem instead of 60 rem).
- Every colour still has a word next to it: a run says "Succeeded" or "Failed", the stats say "2 did not succeed". The history bars repeat the stats, so they are hidden from screen readers.
- Steps of a run come in one after another, and the success bar and the history bars grow in. `prefers-reduced-motion` still turns it all off.

## Limits

- Pages fade in, but not out when the user leaves them. A fade-out needs React Router's data router, and we use `BrowserRouter`.
- The statistics are computed in the browser from the runs the server sends. Runs are kept in memory on the server for the MVP, so a restart resets them (see the known gaps in [architecture.md](../architecture.md)).
- New runs appear when the page is reloaded. Refreshing on its own is planned with the run records in PostgreSQL.
