// Experiment 06: which minimum length keeps the most common passwords out (issue #60).
// Run: node experiment.mjs
// Downloads SecLists' list of the 10 000 most common passwords and counts how many
// each rule would accept. No dependency.

import os from 'node:os';

const LIST =
  'https://raw.githubusercontent.com/danielmiessler/SecLists/master/Passwords/Common-Credentials/10k-most-common.txt';
const MAXIMUM = 128;

const text = await (await fetch(LIST)).text();
const passwords = text.split('\n').map((line) => line.trim()).filter(Boolean);

console.log(`List: ${LIST}`);
console.log(`Machine: ${os.cpus()[0].model}, Node ${process.version}, ${new Date().toISOString()}`);
console.log(`${passwords.length} passwords, most common first.\n`);

console.log('Accepted by a minimum length (maximum 128), among the 10 000 most common passwords');
for (const minimum of [8, 10, 12, 15]) {
  const accepted = passwords.filter((p) => p.length >= minimum && p.length <= MAXIMUM);
  const inTop100 = passwords.slice(0, 100).filter((p) => p.length >= minimum).length;
  console.log(
    `   at least ${String(minimum).padStart(2)}: ${String(accepted.length).padStart(5)} accepted` +
      ` (${((accepted.length / passwords.length) * 100).toFixed(1).padStart(4)} %),` +
      ` ${String(inTop100).padStart(2)} of the top 100` +
      // Examples only from the top 100: further down, the list holds offensive words.
      (inTop100 > 0
        ? `: ${passwords.slice(0, 100).filter((p) => p.length >= minimum).slice(0, 5).join(', ')}`
        : ''),
  );
}

// A composition rule ("a digit and a letter") on top of 8 characters, the classic alternative.
const composed = passwords.filter((p) => p.length >= 8 && /\d/.test(p) && /[a-z]/i.test(p));
console.log(
  `\n   at least 8 with a letter and a digit: ${composed.length} accepted.` +
    ` Most common: ${composed.slice(0, 5).join(', ')}`,
);

const longest = Math.max(...passwords.map((p) => p.length));
console.log(`   longest password of the list: ${longest} characters`);
