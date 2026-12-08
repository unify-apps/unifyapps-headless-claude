#!/usr/bin/env node
// One call per capture: full-resolution screenshot, verbatim describe tree and (optionally) layout.json.
// usage: node capture.mjs --udid <id> --out <path-without-extension> --screen <W>x<H> [--platform ios|android] [--layout] [--burst 0,1,3]
//   --screen is in points (iOS) or dp (Android), never pixels.
//   --burst takes small screenshots <out>-t<sec>.png at those seconds after the call starts, then the settled full-res capture.
// Needs argent on PATH.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const shell = process.platform === 'win32'; // argent is a .cmd there, which Node starts only through a shell
const fail = (message, code) => { process.stderr.write(`${message}\n`); process.exit(code); };

const options = { platform: 'ios', layout: false, burst: '' };
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 1) {
  const flag = argv[i];
  const value = () => { if (i + 1 >= argv.length) fail(`${flag} needs a value`, 2); return argv[++i]; };
  if (flag === '--udid') options.udid = value();
  else if (flag === '--out') options.out = value();
  else if (flag === '--screen') options.screen = value();
  else if (flag === '--platform') options.platform = value();
  else if (flag === '--layout') options.layout = true;
  else if (flag === '--burst') options.burst = value();
  else fail(`unknown flag ${flag}`, 2);
}
if (!options.udid) fail('--udid required', 1);
if (!options.out) fail('--out required', 1);
if (!options.screen) fail('--screen required (points/dp)', 1);
const { udid, out } = options;
fs.mkdirSync(path.dirname(out), { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const seconds = () => Math.floor(Date.now() / 1000); // whole seconds, as `date +%s` counted them

if (options.burst) {
  const start = seconds();
  for (const sec of options.burst.split(/[,\s]+/u).filter(Boolean)) {
    while (seconds() - start < Number(sec)) await sleep(200);
    const shot = spawnSync('argent', ['run', 'screenshot', '--udid', udid, '--scale', '0.4', '--out', `${out}-t${sec}.png`], { stdio: 'ignore', shell });
    if (shot.error || shot.status !== 0) process.stderr.write(`burst t${sec} failed\n`);
  }
}

const full = spawnSync('argent', ['run', 'screenshot', '--udid', udid, '--scale', '1', '--out', `${out}.png`], { stdio: ['inherit', 'ignore', 'inherit'], shell });
if (full.error) fail(`argent: ${full.error.message}`, 127);
if (full.status !== 0) process.exit(full.status ?? 1);

const describe = spawnSync('argent', ['run', 'describe', '--udid', udid, '--json'], { stdio: ['inherit', 'pipe', 'inherit'], encoding: 'utf8', maxBuffer: 256 << 20, shell });
let tree;
try {
  const json = JSON.parse(describe.stdout ?? '');
  tree = `${json.description ?? json.result?.description ?? JSON.stringify(json)}\n`;
} catch (error) {
  fs.writeFileSync(`${out}.txt`, '');
  fail(`describe printed no JSON: ${error.message}`, 1);
}
fs.writeFileSync(`${out}.txt`, tree);
if (describe.error) fail(`argent: ${describe.error.message}`, 127);
if (describe.status !== 0) process.exit(describe.status ?? 1);

if (options.layout) {
  const layout = spawnSync(process.execPath, [path.join(SKILL_DIR, 'scripts', 'layout.mjs'), `${out}.txt`, '--screen', options.screen, '--platform', options.platform], { stdio: ['inherit', 'pipe', 'inherit'], encoding: 'utf8', maxBuffer: 256 << 20 });
  fs.writeFileSync(path.join(path.dirname(out), 'layout.json'), layout.stdout ?? '');
  if (layout.status !== 0) process.exit(layout.status ?? 1);
}
console.log(`saved ${out}.png ${out}.txt (${tree.split('\n').length - 1} tree lines)`);
