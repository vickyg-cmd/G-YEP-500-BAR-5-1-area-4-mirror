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

- **Bricolage Grotesque**, through `@fontsource-variable/bricolage-grotesque` (it replaced Montserrat on 04/12/2026 with the new design). The font files are part of our build: no call to Google Fonts, so the user's address is not sent to a third party, and the page does not depend on another service. One variable file covers every weight we use. Long texts stay at 15 px with a 1.6 line height.
- **lucide-react** for icons: one consistent set, MIT licence, and only the icons we import are in the build. Every icon is `aria-hidden`, and every button keeps its text, so a screen reader reads the same as before.

## Colours and layout (04/12/2026)

- Warm palette: cream page, white surfaces, brown text, yellow for the main action and the current menu item, red for the brand mark. Dark mode uses the same hues.
- A logged-in user has a sidebar (create, menu, language, email, log out) in place of the top bar and the account menu. Below 48 rem it moves above the page.
- Borders of fields and buttons are darker than in the mock-up, to keep 3:1 contrast (WCAG 1.4.11).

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

## Limits

- Pages fade in, but not out when the user leaves them. A fade-out needs React Router's data router, and we use `BrowserRouter`.
- The home page shows the list of workflows, not statistics: the numbers a dashboard would need (runs per day, last run) need a new server route.
