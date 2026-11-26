// Experiment 02: what should login return, a JWT or an opaque session token (issue #60)?
// Run:
//   export RESEARCH_DB_PASSWORD=any-local-value
//   docker compose up -d && npm install && npm start
//   docker compose down
// Measures: what happens to a live token after account deletion, tampering, expiry, and the cost of each check.

import { SignJWT, jwtVerify } from 'jose';
import pg from 'pg';
import { randomBytes, createHash } from 'node:crypto';
import os from 'node:os';

const db = new pg.Client({
  host: '127.0.0.1',
  port: 5433,
  user: 'research',
  database: 'research',
  password: process.env.RESEARCH_DB_PASSWORD,
});
const secret = randomBytes(32); // in the server: JWT_SECRET from the environment
const RUNS = 1000;

const sha256 = (text) => createHash('sha256').update(text).digest('hex');

async function median(fn) {
  const times = [];
  for (let i = 0; i < RUNS; i++) {
    const start = performance.now();
    await fn();
    times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  return times[Math.floor(RUNS / 2)].toFixed(3);
}

// Model A: JWT, only the signature is checked.
async function checkJwtOnly(token) {
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ['HS256'] });
    return `accepted (user ${payload.sub})`;
  } catch (error) {
    return `refused (${error.code})`;
  }
}

// Model B: JWT, then the guard loads the user from the database.
async function checkJwtAndUser(token) {
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ['HS256'] });
    const { rowCount } = await db.query('SELECT 1 FROM users WHERE id = $1', [payload.sub]);
    return rowCount === 1 ? `accepted (user ${payload.sub})` : 'refused (user no longer exists)';
  } catch (error) {
    return `refused (${error.code})`;
  }
}

// Model C: opaque random token; the database keeps only its SHA-256.
async function checkOpaque(token) {
  const { rows } = await db.query(
    'SELECT user_id FROM sessions WHERE token_hash = $1 AND expires_at > now()',
    [sha256(token)],
  );
  return rows.length === 1 ? `accepted (user ${rows[0].user_id})` : 'refused (no session)';
}

async function signJwt(userId, expiresIn = '15m') {
  return new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject(String(userId))
    .setIssuedAt().setExpirationTime(expiresIn).sign(secret);
}

async function createOpaque(userId) {
  const token = randomBytes(32).toString('base64url');
  await db.query(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '15 minutes')",
    [sha256(token), userId],
  );
  return token;
}

await db.connect();
await db.query('DROP TABLE IF EXISTS sessions, users');
await db.query('CREATE TABLE users (id serial PRIMARY KEY, username text UNIQUE NOT NULL)');
await db.query(`CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  user_id int NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL)`);

const { rows } = await db.query("INSERT INTO users (username) VALUES ('fran') RETURNING id");
const userId = rows[0].id;
const jwt = await signJwt(userId);
const opaque = await createOpaque(userId);

console.log(`Machine: ${os.cpus()[0].model}, Node ${process.version}, PostgreSQL 17 in Docker`);
console.log(`Date: ${new Date().toISOString()}\n`);

console.log('1. Fresh tokens of an existing user');
console.log(`   A JWT, signature only : ${await checkJwtOnly(jwt)}`);
console.log(`   B JWT + load the user : ${await checkJwtAndUser(jwt)}`);
console.log(`   C opaque session      : ${await checkOpaque(opaque)}`);

console.log('\n2. Cost of one check, median of 1000, in milliseconds');
console.log(`   A JWT, signature only : ${await median(() => checkJwtOnly(jwt))}`);
console.log(`   B JWT + load the user : ${await median(() => checkJwtAndUser(jwt))}`);
console.log(`   C opaque session      : ${await median(() => checkOpaque(opaque))}`);

console.log('\n3. Tampered tokens');
const [header, payload, signature] = jwt.split('.');
const otherUser = Buffer.from(JSON.stringify({ sub: '999', iat: 0, exp: 9999999999 })).toString('base64url');
const forged = `${header}.${otherUser}.${signature}`;
const noneHeader = Buffer.from(JSON.stringify({ alg: 'none' })).toString('base64url');
const algNone = `${noneHeader}.${payload}.`;
const flipped = jwt.slice(0, -1) + (jwt.endsWith('A') ? 'B' : 'A');
console.log(`   JWT with sub changed to another user : ${await checkJwtOnly(forged)}`);
console.log(`   JWT with "alg": "none", no signature : ${await checkJwtOnly(algNone)}`);
console.log(`   JWT with its last character changed : ${await checkJwtOnly(flipped)}`);
console.log(`   opaque token with one character changed: ${await checkOpaque(opaque.slice(0, -1) + 'x')}`);

console.log('\n4. Expired token');
const expired = await signJwt(userId, '1s');
await new Promise((resolve) => setTimeout(resolve, 1500));
console.log(`   JWT expired 1 s ago : ${await checkJwtOnly(expired)}`);

console.log('\n5. The user deletes their account (ON DELETE CASCADE removes their sessions)');
await db.query('DELETE FROM users WHERE id = $1', [userId]);
console.log(`   A JWT, signature only : ${await checkJwtOnly(jwt)}   <- still works until it expires`);
console.log(`   B JWT + load the user : ${await checkJwtAndUser(jwt)}`);
console.log(`   C opaque session      : ${await checkOpaque(opaque)}`);

const { rows: leftover } = await db.query('SELECT count(*)::int AS n FROM sessions');
console.log(`   sessions left in the database: ${leftover[0].n}`);

await db.end();
