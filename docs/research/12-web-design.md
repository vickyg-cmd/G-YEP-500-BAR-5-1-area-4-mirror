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
- The home page shows the list of workflows, not statistics: the numbers a dashboard would need (runs per day, last run) need a new server route. (14/12: the page of one workflow now sums up its own runs in the browser; see below.)

## Final design (14/12/2026)

Victoria's draft (#151) gave us the palette, the font, the sidebar and the drawing of a workflow. I finished it on the branch `finish-design`. The goal: readable, recognisably ours, accessible, fast, and motion that shows what changed.

### Direction: honey and wire

- A workflow is a wire, and a run is a pulse that travels along it. This one idea appears in three places: the login page (a small example workflow, the pulse runs once), the list (the services of a workflow joined by a wire), and the run view (the path the run took fills in order, and the skipped branch is dashed). Everything else stays quiet.
- I removed what made the pages look generic: labels in capitals, "A · B" strings, four identical number cards (now one summary line), and fields shaped like pills. Fields are now soft rectangles and buttons stay pills, so the shape tells what you click and what you type into.
- Text is bigger: 13, 14, 16, 18, 24 and 32 px. The content is 76 rem wide, the sidebar 15 rem.
- The yellow mark under a title is now a thick underline, so it follows each line when a long title wraps on a phone.

### What changed for the user

| Page | Change |
|---|---|
| Log in, create an account | An example workflow next to the form; hidden under 60 rem |
| Workflows | Services joined by a wire; last run as "Succeeded, 5 minutes ago"; the whole row opens the workflow, the switch stays separate |
| One workflow | On/off in the title row; one summary line (runs, success rate, last run, average time, last 30 runs); a compact list of runs; the path of the chosen run replayed; value names readable ("Task ID"), dates shown as dates, links as links |
| Create a workflow | "Leave without saving?" before losing a draft; the review step draws the workflow; "Plan my week is saved" after saving |
| Services | One row per service, connected ones first, marked by a wire |
| Every page | A "Skip to content" link; on a phone the menu opens as a side panel; a message after each on/off change; a theme switch (my device, light, dark); every new text in English and Spanish |

### Pop-up windows

| | **A. The browser's `<dialog>`** | B. A library (Radix Dialog) | C. Our own `div` |
|---|---|---|---|
| Keeps the focus inside, closes with Escape | built in | built in | to write and test |
| Hides the rest of the page from screen readers | built in (`showModal`) | built in | to write |
| Gives the focus back when it closes | built in | built in | to write |
| New dependency | none | yes | none |

**Decision: A**, in `web/src/components/Dialog.tsx`. Clicking outside closes it through `closedby="any"` (Chrome, Edge, Firefox). In Safari, Escape and the Close button still work.

### Light and dark switch

| | Copy the dark colours under `[data-theme='dark']` | **`light-dark()` in each token** |
|---|---|---|
| Colours written | twice | once |
| Browsers | all | since 2024 (Chrome 123, Firefox 120, Safari 17.5) |

**Decision: `light-dark()`.** `color-scheme` picks the colour. The switch only sets `data-theme` on `<html>` and keeps the choice in `localStorage`. A short script in `index.html` applies it before the first paint, so the page does not flash.

### Loading pages only when opened

I measured it before keeping it: the JavaScript went from 108.3 kB to 100.6 kB compressed. React and the router are most of the file, and every page needs them. 8 kB was not worth a loading state on each page change, so **I did not keep it**.

### Numbers and times

Durations use `Intl.NumberFormat` with units: "1.2s" in English and "1,2s" in Spanish. Minutes are written "3 mins", because "3m" reads as metres. Times are "5 minutes ago" with `Intl.RelativeTimeFormat`.

### Colour fills and motion

One rule for everything you can act on, so it is learned once:

- **Hover**: the row or button fills with honey from the left, in the same direction as the wire.
- **Chosen** (the current page, the chosen run, the chosen theme): the fill is full and stays.
- **Wires draw in**: the joins between services in the list, the bar beside a connected service, the red bar beside a failed run.
- **When a page opens**, its blocks come in one after another, 50 ms apart. The bars of the chart grow from the baseline and each failure meter fills to its share.
- The focus ring snaps in when you move with the keyboard. Messages slide in, then out.

Only `transform`, `opacity` and `background-size` move, so nothing pushes the layout (Lighthouse: layout shift 0 on every signed-in page). `prefers-reduced-motion` still turns all of it off. Everything is in `web/src/design/polish.css`, loaded last: removing the file and its import gives back the quiet version, and nothing else depends on it.

## Evidence (14/12/2026)

```sh
cd web
npm run lint
npm test
npm run build
node ../docs/research/12-web-design/contrast.mjs
```

| Check | Result |
|---|---|
| tests | 87 pass (new: summary, readable values, links, menu panel, theme switch, messages, "Leave without saving?", Workflows stays marked on a workflow page) |
| build | CSS 58.5 kB (10.7 kB compressed), JavaScript 350 kB (108.5 kB compressed) |
| contrast script | every text pair at least 5.40:1 and every border, wire and switch at least 3.30:1, in light and dark |

Lighthouse 12.8, mobile mode (slow phone, slow network), on the production build against a local fake server:

```sh
npx lighthouse http://localhost:5302/workflows/w1 --only-categories=performance,accessibility,best-practices,seo
```

| Page | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| Log in | 99 | 100 | 100 | 100 |
| Workflows | 97 | 100 | 100 | 100 |
| One workflow | 93 to 98 | 100 | 100 | 100 |
| Create a workflow | 98 | 100 | 100 | 100 |
| Services | 98 | 100 | 100 | 100 |
| Activity | 98 | 100 | 100 | 100 |

I ran the page of one workflow four times on the same build: 94, 96, 93 and 98. Only the time the main thread is busy changes (50 to 230 ms), with whatever else the computer is doing, so I give the range.

Lighthouse also flagged one thing its score does not count: the language button showed "ES" but was named "Cambiar a español". A user of voice control says what they see, so the name is now "Español (ES)" (WCAG 2.5.3). It also flagged files sent without compression: `web/nginx.conf` now turns on gzip, and the Docker image now copies `web/public` (the icon and `robots.txt` were missing from it).

## Limits (14/12/2026)

- In Safari, clicking outside a pop-up window does not close it; Escape and the Close button do.
- Services, Activity, Failed runs, My data and the editor are still sample screens. Their real data are issues #161, #126, #142 and #133.
- Step names come from their type ("Create task") and are not translated yet.
