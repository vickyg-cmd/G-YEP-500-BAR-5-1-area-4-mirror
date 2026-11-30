# Research 09: where the web client keeps the session token

Issue #72 (web register and login pages). Date: 29/11/2026. Owner: FranciscooGarciaa. Status: **decided**. Research 02 and ADR 0005 chose an opaque session token, sent as `Authorization: Bearer`. This one decides where the web client keeps it between pages.

## Question

Issue #72 asks: "the token is kept and sent with every call. A protected page redirects to login". Where is it kept?

It matters because the token is the user's account for 7 days. Whoever has it can read and change the user's workflows, and later use their connected services.

## Options

| Option | After a reload | In a new tab | When the tab is closed | Server changes |
|---|---|---|---|---|
| A. `localStorage` | kept | kept | **kept** until logout or expiry | none |
| **B. `sessionStorage`** | **kept** | not kept: log in again | **forgotten** | none |
| C. memory only (a variable) | **lost**: log in again | not kept | forgotten | none |
| D. `httpOnly` cookie | kept | kept | depends on the cookie | **yes**: the server sets the cookie, CORS with credentials, CSRF protection, and a second login path, because the mobile app (#75) keeps using `Bearer` |

The first three columns come from the HTML Standard (Web storage) and are not measured here.

The OWASP HTML5 Security Cheat Sheet says not to keep session identifiers in `localStorage`, and to prefer `sessionStorage` when the data does not need to outlive the tab.

## Experiment

```sh
cd web && npm install
cd ../docs/research/09-web-session-storage
node experiment.mjs
```

[`experiment.mjs`](09-web-session-storage/experiment.mjs) opens a page in jsdom for each option. The page keeps the token and later calls the server with it. A second script in the same page plays an XSS attack, and tries to:

1. read the token directly;
2. replace `fetch()` and catch the token on the page's next call;
3. call the server as the user.

## Result

jsdom 31.0.1, Node 26.13.1, 29/11/2026. Full output in [`result.txt`](09-web-session-storage/result.txt).

| Option | reads the token | catches it on the next call | calls the server as the user |
|---|---|---|---|
| A. `localStorage` | yes | yes | yes |
| B. `sessionStorage` | yes | yes | yes |
| C. memory only | **no** | **yes** | yes |
| D. `httpOnly` cookie | no | no | **yes** |

What it shows:

1. **Memory only does not protect the token.** The attacker cannot read the variable, but it replaces `fetch()` and catches the token on the next call. It costs a login after every reload for nothing.
2. **An `httpOnly` cookie is the only option the attacker cannot steal.** But the attacker still calls the server as the user, with the browser adding the cookie. It acts as the user while the page is open, instead of taking the token away.
3. **With any option, an XSS acts as the user.** The real protection is to stop XSS from happening: React escapes every text it shows, and the client never inserts HTML (`dangerouslySetInnerHTML` is not used).

## Decision

**B. `sessionStorage`**, in [`web/src/session/stored-session.ts`](../../web/src/session/stored-session.ts).

1. **It is as safe as memory** (point 1) and survives a reload, so the user is not logged out by pressing F5.
2. **It is forgotten when the tab is closed.** On a shared computer, the next person does not find the account open, which `localStorage` allows for 7 days.
3. **It needs no change to the server or the mobile app.** The cookie (D) is the stronger option, but it changes the server, adds CSRF protection and makes two login paths. For our MVP, the gain (the token cannot be taken away) does not pay for that.
4. **The damage of a stolen token is limited elsewhere.** It expires after 7 days. "Log out" deletes it on the server (ADR 0005), so it stops working everywhere. When the server answers `401` (expired, logged out, user deleted), the client forgets it and opens the login page.

The cost: a link opened in a new tab asks to log in again.

## How it is tested

[`web/src/session/session.test.tsx`](../../web/src/session/session.test.tsx) and the page tests check that:
- a protected page sends to `/login`, then back to the page after login;
- the token is kept after a reload, and an expired token is forgotten;
- every call sends `Authorization: Bearer`;
- a `401` forgets the token and says why;
- "log out" calls the server and forgets the token.

## Limits

- jsdom is not a real browser. The attacks use only standard JavaScript, so a browser behaves the same way, but this was not run in a browser.
- No Content-Security-Policy yet. It would make an XSS harder, and is the next step, with the deployment (Compose, #95).
- If the evaluation shows that the new-tab login is a problem, we switch to D. The client already has only one place that reads the token, `stored-session.ts`.
