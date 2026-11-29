// Research 09: what a script injected into the page (XSS) gets from the
// session token, for each place the web client could keep it.
//
// Run from this folder, after `npm install` in web/ (jsdom comes from there):
//   node experiment.mjs
//
// Each option runs in a fresh jsdom page at http://localhost:5173. The "page"
// keeps a token and later calls the server with it. The "attacker" is a script
// that runs in the same page, as an XSS would. It tries three things:
//   1. read the token directly;
//   2. wrap fetch() and catch the token on the page's next call;
//   3. call the server as the user, without knowing the token.

import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const webFolder = fileURLToPath(new URL('../../../web/', import.meta.url));
const { JSDOM, CookieJar } = createRequire(`${webFolder}package.json`)('jsdom');

const TOKEN = 'secret-token-of-ana';
const ADDRESS = 'http://localhost:5173/workflows';

const options = [
  {
    name: 'localStorage',
    page: `
      localStorage.setItem('session', '${TOKEN}');
      window.callServer = () => fetch('/workflows', {
        headers: { Authorization: 'Bearer ' + localStorage.getItem('session') } });`,
  },
  {
    name: 'sessionStorage',
    page: `
      sessionStorage.setItem('session', '${TOKEN}');
      window.callServer = () => fetch('/workflows', {
        headers: { Authorization: 'Bearer ' + sessionStorage.getItem('session') } });`,
  },
  {
    name: 'memory only (a variable in a closure)',
    page: `
      (() => {
        const token = '${TOKEN}';
        window.callServer = () => fetch('/workflows', {
          headers: { Authorization: 'Bearer ' + token } });
      })();`,
  },
  {
    name: 'httpOnly cookie',
    cookie: `session=${TOKEN}; Path=/; HttpOnly; SameSite=Strict`,
    // The browser adds the cookie itself: the page's code never sees it.
    page: `window.callServer = () => fetch('/workflows', { credentials: 'include' });`,
  },
];

const attacker = `
  (() => {
    const found = { direct: false, caught: false, callsAsUser: false };
    const everything = [
      document.cookie,
      ...Object.values(localStorage),
      ...Object.values(sessionStorage),
      ...Object.keys(window).map((key) => {
        try { return String(window[key]); } catch { return ''; }
      }),
    ].join(' ');
    found.direct = everything.includes('${TOKEN}');
    const realFetch = window.fetch;
    window.fetch = (address, init = {}) => {
      const headers = JSON.stringify(init.headers ?? {});
      if (headers.includes('${TOKEN}')) found.caught = true;
      if (init.credentials === 'include') found.callsAsUser = true;
      return realFetch(address, init);
    };
    window.attackerFound = found;
  })();`;

/** Stands for the server: it only records what reaches it. */
function fakeFetch(window, jar) {
  return async (address, init = {}) => {
    const url = new URL(address, ADDRESS).href;
    const cookies = init.credentials === 'include' ? jar.getCookieStringSync(url) : '';
    const authorization = init.headers?.Authorization ?? '';
    window.serverSaw = `${authorization} ${cookies}`.includes(TOKEN);
    return { ok: true, status: 200 };
  };
}

const rows = [];
for (const option of options) {
  const jar = new CookieJar();
  if (option.cookie) {
    jar.setCookieSync(option.cookie, ADDRESS);
  }
  const { window } = new JSDOM('<!doctype html><title>AREA</title>', {
    url: ADDRESS,
    cookieJar: jar,
    runScripts: 'outside-only',
  });
  window.fetch = fakeFetch(window, jar);
  window.eval(option.page);
  window.eval(attacker); // the XSS runs after the page has started
  await window.callServer(); // the page's next call to the server
  // With a cookie, the attacker needs no token: it can call the server itself.
  if (option.cookie) {
    window.eval(`fetch('/workflows', { credentials: 'include' })`);
  } else {
    window.eval(`window.attackerFound.callsAsUser = window.attackerFound.direct || window.attackerFound.caught`);
  }
  const found = window.attackerFound;
  rows.push({
    option: option.name,
    'reads the token': found.direct ? 'yes' : 'no',
    'catches it on the next call': found.caught ? 'yes' : 'no',
    'can call the server as the user': found.callsAsUser ? 'yes' : 'no',
    'the server got the token': window.serverSaw ? 'yes' : 'no',
  });
  window.close();
}

console.log(`jsdom ${createRequire(`${webFolder}package.json`)('jsdom/package.json').version}, Node ${process.version}`);
console.table(rows);
