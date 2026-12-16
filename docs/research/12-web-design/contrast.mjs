import { readFileSync } from 'node:fs';

const tokensFile = new URL('../../../web/src/design/tokens.css', import.meta.url);
const css = readFileSync(tokensFile, 'utf8');

const TEXT = 4.5;
const GRAPHIC = 3;
const CHECKS = [
  ['text', 'page', TEXT],
  ['text', 'surface', TEXT],
  ['text-muted', 'page', TEXT],
  ['text-muted', 'surface', TEXT],
  ['text-muted', 'surface-muted', TEXT],
  ['text-faint', 'surface', TEXT],
  ['primary-text', 'primary', TEXT],
  ['accent', 'page', TEXT],
  ['success', 'success-soft', TEXT],
  ['danger', 'danger-soft', TEXT],
  ['danger', 'surface', TEXT],
  ['border-strong', 'page', GRAPHIC],
  ['border-strong', 'surface', GRAPHIC],
  ['wire', 'page', GRAPHIC],
  ['wire', 'surface', GRAPHIC],
  ['switch-on', 'surface', GRAPHIC],
];

function readColour(name, theme) {
  const match = css.match(new RegExp(`--color-${name}:\\s*([^;]+);`));
  if (!match) {
    throw new Error(`No token --color-${name}`);
  }
  const pair = match[1].match(/light-dark\((#[0-9a-f]{6}),\s*(#[0-9a-f]{6})\)/i);
  if (!pair) {
    return match[1].trim();
  }
  return theme === 'light' ? pair[1] : pair[2];
}

function luminance(hex) {
  const [red, green, blue] = [1, 3, 5]
    .map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(first, second) {
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

let failures = 0;
for (const theme of ['light', 'dark']) {
  console.log(`\n${theme}`);
  for (const [front, back, minimum] of CHECKS) {
    const ratio = contrast(readColour(front, theme), readColour(back, theme));
    const passes = ratio >= minimum;
    failures += passes ? 0 : 1;
    console.log(
      `${passes ? 'ok  ' : 'FAIL'} ${`${front} on ${back}`.padEnd(32)} ${ratio.toFixed(2)} (needs ${minimum})`,
    );
  }
}
console.log(failures === 0 ? '\nEvery pair passes WCAG AA.' : `\n${failures} pair(s) fail.`);
process.exit(failures === 0 ? 0 : 1);
