#!/usr/bin/env node
// Copies Playwright's driver into tools/playwright, which ships with the plugin,
// so no laptop needs npm to drive a browser.
//
//   node scripts/release/copy-playwright.mjs          writes the copy
//   node scripts/release/copy-playwright.mjs --check  says what differs, and changes nothing
//
// The version and its fingerprint are in scripts/release/playwright/package-lock.json, and
// `npm ci` refuses a download that does not match them. To move to another version,
// change it there, run this, then run scripts/release/browser-test.mjs.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '../..');
const LOCK = path.join(ROOT, 'scripts/release/playwright');
const TO = path.join(ROOT, 'tools/playwright/playwright-core');
// Screens we never open, types, and install scripts for other browsers.
const LEFT_OUT = ['lib/vite', 'types', 'bin', 'README.md', 'index.d.ts'];
const leftOut = (file) => LEFT_OUT.some((part) => file === part || file.startsWith(`${part}/`));

/** The files under a folder, each with its bytes, by path from it. A link is listed as one, so it never matches a file. */
function filesIn(folder, at = '') {
  if (!fs.existsSync(folder)) return new Map();
  return new Map(fs.readdirSync(path.join(folder, at), { withFileTypes: true }).flatMap((entry) => {
    const file = at ? `${at}/${entry.name}` : entry.name;
    if (entry.isDirectory()) return [...filesIn(folder, file)];
    return [[file, entry.isFile() ? fs.readFileSync(path.join(folder, file)) : null]];
  }));
}

/** What differs between the official files and the copy. Empty when they match. */
export function differences(official, copy) {
  const wanted = new Map([...official].filter(([file]) => !leftOut(file)));
  return [
    ...[...wanted.keys()].filter((file) => !copy.has(file)).map((file) => `missing: ${file}`),
    ...[...copy.keys()].filter((file) => !wanted.has(file)).map((file) => `not Playwright's: ${file}`),
    ...[...wanted].filter(([file, bytes]) => copy.has(file) && !(copy.get(file)?.equals(bytes))).map(([file]) => `changed: ${file}`),
  ];
}

function main() {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'copy-playwright-'));
  try {
    for (const file of ['package.json', 'package-lock.json']) fs.copyFileSync(path.join(LOCK, file), path.join(temp, file));
    const run = spawnSync('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: temp, stdio: 'inherit' });
    if (run.status !== 0) return run.status ?? 1;
    const official = filesIn(path.join(temp, 'node_modules/playwright-core'));
    if (!process.argv.includes('--check')) {
      fs.rmSync(TO, { recursive: true, force: true });
      for (const [file, bytes] of official) {
        if (leftOut(file)) continue;
        fs.mkdirSync(path.dirname(path.join(TO, file)), { recursive: true });
        fs.writeFileSync(path.join(TO, file), bytes);
      }
    }
    const found = differences(official, filesIn(TO));
    if (!found.length) { console.log('tools/playwright/playwright-core is the official Playwright, less the parts we leave out.'); return 0; }
    console.error(`tools/playwright/playwright-core is not the official Playwright:\n${found.map((line) => `  ${line}`).join('\n')}\nRun: node scripts/release/copy-playwright.mjs`);
    return 1;
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === import.meta.filename) process.exit(main());
