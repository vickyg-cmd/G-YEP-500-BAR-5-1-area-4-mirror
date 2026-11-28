# Research 08: which router and which translation tool for the web client

Issue #57 (web skeleton). Date: 28/11/2026. Owner: kamal999A. Status: **decided**. Affects #72 and #74 (Francisco's pages) and #73 (builder), which are written on top of this skeleton, and #75 (mobile), which can reuse the translation approach.

## Question

ADR 0001 chose React with Vite, but left open "the translation library", and the skeleton also needs a router. Issue #57 asks for:

- three routes: login, register, workflows;
- **all texts in one translation file, so the second language is only a file later**;
- lint, one test and the build passing.

Two choices, each with real alternatives. Bundle size matters a little (the subject asks for common browsers and phones), but the second point matters more: a second language added later must not silently show broken text. The subject requires two languages on the whole main flow, and WCAG AA.

## Options

| Need | Option | Idea |
|---|---|---|
| Router | **A. React Router** | the most used React router. Three members already shipped it |
| | **B. TanStack Router** | newer, every route and parameter is typed |
| | C. No router | one `useState` with the current page | 
| Translations | **D. react-i18next** | the most used library: texts in JSON files, read with `t('login.title')` |
| | **E. Hand-written dictionary** | one TypeScript object per language, typed from the English one, given to the pages by a React context |

**C** is rejected without an experiment: the address bar would not change, so the browser's back button and a link to `/workflows` would not work, and #72 needs "a protected page redirects to login".

## Experiment

```sh
cd docs/research/08-web-routing-and-translations
npm install
npm start
```

[`experiment.mjs`](08-web-routing-and-translations/experiment.mjs):

1. builds each candidate in [`candidates/`](08-web-routing-and-translations/candidates) for production with Vite, and gzips its JavaScript. Each router candidate has the same three routes and links; each translation candidate shows the same text;
2. type-checks [`mistakes/`](08-web-routing-and-translations/mistakes): the same two mistakes written with D and with E. A French text is forgotten, and a page reads a key with a typo (`login.titel`);
3. runs react-i18next with the same two mistakes, to see what the user would see.

## Result

Windows 11, Node 22.17.0, 28/11/2026. Full output in [`result.txt`](08-web-routing-and-translations/result.txt).

| Candidate | Gzipped JavaScript | Added to plain React |
|---|---|---|
| plain React | 65.9 KiB | — |
| A. React Router 8.5 | 78.6 KiB | **+12.8 KiB** |
| B. TanStack Router 1.170 | 91.4 KiB | +25.5 KiB |
| D. react-i18next 18 | 83.6 KiB | +17.7 KiB |
| E. dictionary | 65.9 KiB | **+0.1 KiB** |

| Mistake | D. react-i18next | E. dictionary |
|---|---|---|
| French text forgotten | no error. The page shows `login.title` | **build fails**: `Property 'title' is missing` |
| Key misspelled | no error. The page shows `login.titel` | **build fails**: `Did you mean 'title'?` |

## What it shows

- **A costs half of B**, and our routes are simple: three pages now, one `:id` parameter later. B's typed parameters would help on a large app, not on ours.
- **E catches both mistakes before the page exists**, and D catches none in its default setup: a user would read `login.title` on a French page. D can be told the types of the English file, which catches the typo. Catching the forgotten French text then needs the French file to be typed from the English one, which is exactly E, plus a library.
- **E adds nothing to the page.** D adds 17.7 KiB, more than the router.
- **What D does better:** plural rules, language detection from the browser, and loading languages on demand. Our main flow has a few dozen short texts in two languages. When a text needs a number, a function in the dictionary does it: `workflowCount: (count: number) => ...`.

## Decision

**A. React Router**, in its declarative mode (`<BrowserRouter>`, `<Routes>`, `<Route>`), and **E. a hand-written dictionary**: `web/src/translations/english.ts` holds every text, and every other language is a file typed `Texts`, so a forgotten or misspelled text stops the build.

We do not take TanStack Router for this project: it costs twice as much for type safety our few routes do not need, and nobody in the team has used it. We do not take react-i18next for this project: in its default setup it shows a raw key to the user instead of failing the build, and its strengths (plural rules for many languages, loading on demand) do not apply to two languages and a few dozen texts.

The same dictionary works in React Native, so the mobile client (#75) can use the same approach with no library.

## Limits

- **Plurals and dates are written by hand.** If a third language with complex plural rules is added, or texts grow into the hundreds, react-i18next becomes worth its size: the texts can be moved into its JSON files, one object per language.
- **The language is chosen in the page, not detected** from the browser for now. Remembering the choice and setting `<html lang>` (WCAG 3.1.1) is done when the second language arrives (FIN-21).
- **React Router 8.5 asks for Node 22.22 or later.** It installs and builds on 22.17 with a warning, and CI uses the latest Node 22. Update Node locally to remove the warning.
- Sizes are measured for a minimal page. On the real client, both libraries' share of the total shrinks as our own code grows; the ranking does not change.
