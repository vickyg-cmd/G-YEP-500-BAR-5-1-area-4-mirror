import react from '@vitejs/plugin-react';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import i18next from 'i18next';
import { build } from 'vite';

const CANDIDATES = [
  'baseline',
  'react-router',
  'tanstack-router',
  'react-i18next',
  'dictionary',
];
const MISTAKE_FILES = ['dictionary-mistakes.ts', 'react-i18next-mistakes.ts'];
const OUTPUT_FOLDER = 'dist';
const TYPE_CHECK_SETTINGS = [
  '--noEmit',
  '--strict',
  '--skipLibCheck',
  '--target',
  'es2023',
  '--module',
  'esnext',
  '--moduleResolution',
  'bundler',
  '--allowImportingTsExtensions',
];

async function measureGzippedSize(candidate) {
  const outputFolder = join(OUTPUT_FOLDER, candidate);
  await build({
    logLevel: 'silent',
    plugins: [react()],
    build: {
      outDir: outputFolder,
      emptyOutDir: true,
      rollupOptions: { input: `candidates/${candidate}.tsx` },
    },
  });
  const javascriptFiles = readdirSync(join(outputFolder, 'assets')).filter(
    (fileName) => fileName.endsWith('.js'),
  );
  return javascriptFiles
    .map((fileName) => readFileSync(join(outputFolder, 'assets', fileName)))
    .reduce((total, content) => total + gzipSync(content).length, 0);
}

function countTypeErrors(mistakeFile) {
  const typeScriptCompiler = join('node_modules', 'typescript', 'bin', 'tsc');
  try {
    execFileSync(
      process.execPath,
      [
        typeScriptCompiler,
        join('mistakes', mistakeFile),
        ...TYPE_CHECK_SETTINGS,
      ],
      { encoding: 'utf8' },
    );
    return { count: 0, messages: [] };
  } catch (failedCheck) {
    const messages = failedCheck.stdout
      .split('\n')
      .filter((line) => line.includes(mistakeFile) && line.includes('error'));
    return { count: messages.length, messages };
  }
}

async function showMissingTextAtRuntime() {
  await i18next.init({
    lng: 'fr',
    resources: {
      en: { translation: { login: { title: 'Log in' } } },
      fr: { translation: { login: {} } },
    },
  });
  return {
    forgottenInFrench: i18next.t('login.title'),
    misspelledKey: i18next.t('login.titel'),
  };
}

console.log('1. Gzipped JavaScript of each candidate, and what it adds to plain React');
const baselineSize = await measureGzippedSize('baseline');
for (const candidate of CANDIDATES) {
  const size =
    candidate === 'baseline' ? baselineSize : await measureGzippedSize(candidate);
  const addedSize = size - baselineSize;
  console.log(
    `   ${candidate.padEnd(16)} ${(size / 1024).toFixed(1).padStart(6)} KiB   +${(addedSize / 1024).toFixed(1)} KiB`,
  );
}
rmSync(OUTPUT_FOLDER, { recursive: true, force: true });

console.log('\n2. Type errors for a forgotten translation and a misspelled key (2 mistakes per file)');
for (const mistakeFile of MISTAKE_FILES) {
  const { count, messages } = countTypeErrors(mistakeFile);
  console.log(`   ${mistakeFile.padEnd(28)} ${count} of 2 caught`);
  for (const message of messages) console.log(`      ${message.trim()}`);
}

console.log('\n3. What react-i18next shows at runtime, with no error');
const shownTexts = await showMissingTextAtRuntime();
console.log(`   forgotten French text: "${shownTexts.forgottenInFrench}"`);
console.log(`   misspelled key:        "${shownTexts.misspelledKey}"`);
