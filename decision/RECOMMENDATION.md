# Stack recommendation

Issue #11, task P08. Date: 16/11/2026. Written by Francisco. Status: **decided** in the team chat (#10).

## Recommendation

**Stack A: React (web), React Native with Expo (mobile), NestJS (server), PostgreSQL (data).**

| Part | Document |
|---|---|
| Front-end | [`0001-frontend.md`](../docs/adr/0001-frontend.md) |
| Back-end | [`0002-backend.md`](../docs/adr/0002-backend.md) |
| Database | [`0003-database.md`](../docs/adr/0003-database.md) |

All four matrices put A first, with no criterion more than 2 points apart ([`comparison.md`](../docs/decision/matrixes/comparison.md)):

| Matrix | A | B | C |
|---|---|---|---|
| kamal999A | 35 | 28 | 29 |
| AlecBeausoleil | 35 | 29 | 28 |
| FranciscooGarciaa | 34 | 28 | 24 |
| vickyg-cmd | 34 | 28 | 27 |

## Why

1. **Best fit.** Our data is relational, and PostgreSQL checks it.
2. **One language.** TypeScript for server, web and mobile, so everyone can review everything.
3. **Safest scan.** 0 vulnerabilities in server and web.

## Why not the others

- **B** was the fastest spike, but nobody knows if Flutter Web can reach WCAG AA, and its MariaDB driver has 4 vulnerabilities.
- **C**: MongoDB does not check our data, and Vue plus Kotlin means two client codebases.

## Main risks

- The mobile app was never run: first task of M12 is running it on a real phone.
- Tables built from code: migrations from the first schema (M02).

**Fallback:** if Expo cannot reach the server in the first MVP week, React Native without Expo, or Flutter for mobile only.
