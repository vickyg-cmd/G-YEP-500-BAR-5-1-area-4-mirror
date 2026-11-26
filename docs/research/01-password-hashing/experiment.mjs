// Experiment 01: how should the server hash passwords (issue #60)?
// Run: npm install && npm start
// Measures 3 things: hashing time, bcrypt's 72-byte limit, and the login timing leak.

import { hash as argonHash, verify as argonVerify, Algorithm } from '@node-rs/argon2';
import { hash as bcryptHash, verify as bcryptVerify } from '@node-rs/bcrypt';
import os from 'node:os';

const RUNS = 20;

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

async function timeIt(fn) {
  const times = [];
  for (let i = 0; i < RUNS; i++) {
    const start = performance.now();
    await fn();
    times.push(performance.now() - start);
  }
  return median(times).toFixed(1);
}

console.log(`Machine: ${os.cpus()[0].model}, ${os.cpus().length} cores, Node ${process.version}`);
console.log(`Date: ${new Date().toISOString()}`);
console.log(`Each time is the median of ${RUNS} runs, in milliseconds.\n`);

// ---------- 1. Hashing time ----------
// OWASP Password Storage Cheat Sheet: argon2id m=19 MiB, t=2, p=1 as a minimum; bcrypt cost 10 as a minimum.
const password = 'correct horse battery staple';
const argonOwasp = { algorithm: Algorithm.Argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 };
const argonStrong = { algorithm: Algorithm.Argon2id, memoryCost: 65536, timeCost: 3, parallelism: 1 };

console.log('1. Time to hash one password');
console.log(`   argon2id m=19 MiB t=2 p=1 (OWASP minimum): ${await timeIt(() => argonHash(password, argonOwasp))} ms`);
console.log(`   argon2id m=64 MiB t=3 p=1               : ${await timeIt(() => argonHash(password, argonStrong))} ms`);
console.log(`   bcrypt cost 10 (OWASP minimum)           : ${await timeIt(() => bcryptHash(password, 10))} ms`);
console.log(`   bcrypt cost 12                           : ${await timeIt(() => bcryptHash(password, 12))} ms`);

// ---------- 2. bcrypt's 72-byte limit ----------
// Two different passwords that share their first 72 bytes.
const prefix = 'a'.repeat(72);
const passwordA = prefix + 'first-ending';
const passwordB = prefix + 'a-completely-different-ending';

const bcryptStored = await bcryptHash(passwordA, 10);
const argonStored = await argonHash(passwordA, argonOwasp);

console.log('\n2. A user registers with password A, an attacker logs in with password B');
console.log('   (A and B share their first 72 bytes, then differ)');
console.log(`   bcrypt   accepts B: ${await bcryptVerify(passwordB, bcryptStored)}`);
console.log(`   argon2id accepts B: ${await argonVerify(argonStored, passwordB)}`);

// The same problem with characters that take several bytes in UTF-8.
const emoji = '🔒'.repeat(18); // 18 characters, 4 bytes each = 72 bytes
const emojiStored = await bcryptHash(emoji + 'secret-part', 10);
console.log(`   bcrypt, 18 emoji + "secret-part", login with only the 18 emoji: ${await bcryptVerify(emoji, emojiStored)}`);

// ---------- 3. Login timing leak (user enumeration) ----------
// Naive login: if the user does not exist, answer at once. If it exists, verify the hash.
// An attacker measuring the answer time learns which usernames exist.
const users = new Map([['fran', await argonHash(password, argonOwasp)]]);
const dummyHash = await argonHash('dummy-password-never-used', argonOwasp);

async function naiveLogin(username, pwd) {
  const stored = users.get(username);
  if (!stored) return false;
  return argonVerify(stored, pwd);
}

async function protectedLogin(username, pwd) {
  const stored = users.get(username);
  // Always verify a hash, even for an unknown user, so both answers take the same time.
  const ok = await argonVerify(stored ?? dummyHash, pwd);
  return Boolean(stored) && ok;
}

console.log('\n3. Login answer time: existing user with a wrong password vs unknown user');
console.log(`   naive     , existing user : ${await timeIt(() => naiveLogin('fran', 'wrong'))} ms`);
console.log(`   naive     , unknown user  : ${await timeIt(() => naiveLogin('nobody', 'wrong'))} ms`);
console.log(`   protected , existing user : ${await timeIt(() => protectedLogin('fran', 'wrong'))} ms`);
console.log(`   protected , unknown user  : ${await timeIt(() => protectedLogin('nobody', 'wrong'))} ms`);
console.log(`   protected , unknown user, correct password of fran: ${await protectedLogin('nobody', password)} (must be false)`);
