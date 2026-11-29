// Experiment 05: what the workflow API tells about other users' data, and the
// shape of its errors (issue #65).
// Run against a running server: SERVER=http://localhost:8080 node experiment.mjs
// No dependency: it only uses fetch.

import os from 'node:os';
import { randomUUID } from 'node:crypto';

const SERVER = process.env.SERVER;
if (!SERVER) {
  console.error('Set SERVER, for example SERVER=http://localhost:8080');
  process.exit(1);
}
const RUNS = 200;
const PASSWORD = 'correct horse battery staple';

async function call(method, path, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const start = performance.now();
  const response = await fetch(`${SERVER}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, text, ms: performance.now() - start, type: response.headers.get('content-type') };
}

async function newUser(name) {
  const email = `${name}-${randomUUID()}@example.com`;
  await call('POST', '/auth/register', { body: { email, password: PASSWORD } });
  const login = await call('POST', '/auth/login', { body: { email, password: PASSWORD } });
  return JSON.parse(login.text).token;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

const definition = {
  trigger: { id: 'trigger', type: 'timer.every_minutes', params: { minutes: '5' } },
  steps: [{ id: 'first_task', type: 'todoist.create_task', params: { content: 'Fired on {{ trigger.weekday }}' } }],
};

console.log(`Server: ${SERVER}`);
console.log(`Machine: ${os.cpus()[0].model}, Node ${process.version}`);
console.log(`Date: ${new Date().toISOString()}\n`);

const ana = await newUser('ana');
const bob = await newUser('bob');
const created = await call('POST', '/workflows', { token: ana, body: { name: 'Ana workflow', definition } });
const anaWorkflow = JSON.parse(created.text).id;

// ---------- 1. Can Bob tell that Ana's workflow exists? ----------
console.log("1. Bob asks for Ana's workflow, and for an id that does not exist");
const existing = [];
const missing = [];
for (let i = 0; i < RUNS; i++) {
  existing.push(await call('GET', `/workflows/${anaWorkflow}`, { token: bob }));
  missing.push(await call('GET', `/workflows/${randomUUID()}`, { token: bob }));
}
const sameBodies = existing.every((r, i) => r.status === missing[i].status && r.text === missing[i].text);
console.log(`   Ana's workflow : status ${existing[0].status}, body ${existing[0].text}`);
console.log(`   unknown id     : status ${missing[0].status}, body ${missing[0].text}`);
console.log(`   identical status and body in all ${RUNS} pairs: ${sameBodies}`);
console.log(`   median time, Ana's workflow: ${median(existing.map((r) => r.ms)).toFixed(2)} ms`);
console.log(`   median time, unknown id    : ${median(missing.map((r) => r.ms)).toFixed(2)} ms`);
const patch = await call('PATCH', `/workflows/${anaWorkflow}`, { token: bob, body: { enabled: false } });
const stillEnabled = JSON.parse((await call('GET', `/workflows/${anaWorkflow}`, { token: ana })).text).enabled;
console.log(`   Bob disables it: status ${patch.status}; still enabled for Ana: ${stillEnabled}\n`);

// ---------- 2. Can Bob guess ids? ----------
console.log('2. Guessing ids');
const bobCreated = JSON.parse((await call('POST', '/workflows', { token: bob, body: { name: 'Bob workflow', definition } })).text).id;
let hits = 0;
const GUESSES = 2000;
for (let i = 0; i < GUESSES; i++) {
  const guess = await call('GET', `/workflows/${randomUUID()}`, { token: bob });
  if (guess.status !== 404) hits++;
}
console.log(`   Bob's own id: ${bobCreated} (UUID v4, 122 random bits)`);
console.log(`   ${GUESSES} random guesses: ${hits} found a workflow`);
console.log(`   With auto-increment integers, Bob's id minus 1 would be the previous workflow of the database.`);
const notUuid = await call('GET', '/workflows/1', { token: bob });
console.log(`   GET /workflows/1: status ${notUuid.status}, body ${notUuid.text}\n`);

// ---------- 3. One error shape ----------
console.log('3. Shape of every error');
await call('POST', '/auth/register', { body: { email: 'x@example.com', password: PASSWORD } });
const cases = [
  ['register, email already used', 'POST', '/auth/register', { body: { email: 'x@example.com', password: PASSWORD } }],
  ['register, short password', 'POST', '/auth/register', { body: { email: 'y@example.com', password: '123' } }],
  ['register, unknown field', 'POST', '/auth/register', { body: { email: 'z@example.com', password: PASSWORD, isAdmin: true } }],
  ['register, body is not JSON', 'POST', '/auth/register', { body: '{"email":' }],
  ['login, wrong password', 'POST', '/auth/login', { body: { email: 'x@example.com', password: 'wrong password' } }],
  ['workflows, no token', 'GET', '/workflows', {}],
  ['workflows, bad token', 'GET', '/workflows', { token: 'not-a-token' }],
  ['workflow, broken definition', 'POST', '/workflows', { token: bob, body: { name: 'x', definition: { trigger: {}, steps: [] } } }],
  ['workflow, id not a UUID', 'GET', '/workflows/1', { token: bob }],
  ['workflow, not found', 'GET', `/workflows/${randomUUID()}`, { token: bob }],
  ['unknown route', 'GET', '/nothing-here', {}],
];
let consistent = 0;
let counted = 0;
for (const [name, method, path, options] of cases) {
  const result = await call(method, path, options);
  counted++;
  const body = JSON.parse(result.text);
  const keys = Object.keys(body).sort().join(',');
  const ok =
    typeof body.statusCode === 'number' &&
    body.statusCode === result.status &&
    typeof body.error === 'string' &&
    typeof body.message === 'string' &&
    (result.status === 400 ? Array.isArray(body.errors) || body.errors === undefined : body.errors === undefined);
  if (ok) consistent++;
  const fields = Array.isArray(body.errors) ? body.errors.map((e) => e.path).join(', ') : '-';
  console.log(`   ${String(result.status).padEnd(4)} ${ok ? 'same shape ' : 'DIFFERENT  '} ${name.padEnd(30)} keys: ${keys.padEnd(30)} fields: ${fields}`);
}
console.log(`   ${consistent} of ${counted} errors have the shared shape { statusCode, error, message, errors? }`);
