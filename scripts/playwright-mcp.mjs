#!/usr/bin/env node
// Starts the Playwright MCP server on a browser profile of its own. The Node
// version of what `playwright-mcp.sh` did, so it runs on Windows as well.
//
// By default every server started from the same folder shares one on-disk Chrome
// profile, so a second Claude session fails with "Browser is already in use" and
// either waits or stops the first session's browser to take it. `--isolated` avoids
// the sharing, but on managed Macs (mandatory Chrome cloud enrollment) Chrome dies at
// launch in isolated mode. So each server gets its own on-disk profile, named after
// this process's PID; this process stays the server's parent for its whole life.
//
// The server is the copy of Playwright that ships in tools/playwright, so it needs no
// npm, which many companies block. Its browser is the one platform/browsers.mjs names:
// Playwright's Chrome for Testing when it is on disk, else the Chrome or Edge on this
// computer. `node skills/app-verify/scripts/browser.mjs --install`, which the
// app-test-author skill runs before its first browser call, downloads the first: this
// server has no install tool.
import './lib/runtime-path.mjs'; // first: UnifyApps Headless's own runtimes on PATH, for the programs this starts
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { browserNow } from './platform/browsers.mjs';

const SERVER = path.resolve(import.meta.dirname, '../tools/playwright/mcp.cjs');
const IDLE_MINUTES = 10;

const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; } };
const has = (command) => spawnSync(command, ['-h'], { stdio: 'ignore' }).error?.code !== 'ENOENT';

/** True when nothing in `dir` changed in the last `minutes`. */
function idleFor(dir, minutes) {
  const cutoff = Date.now() - minutes * 60_000;
  const stack = [dir];
  while (stack.length) {
    const current = stack.pop();
    let stat;
    try { stat = fs.lstatSync(current); } catch { continue; }
    if (stat.mtimeMs > cutoff) return false;
    if (stat.isDirectory()) {
      try { for (const name of fs.readdirSync(current)) stack.push(path.join(current, name)); } catch { /* unreadable */ }
    }
  }
  return true;
}

/**
 * Cleans up after servers that have exited; a live server's profile and browser are
 * never touched. A browser that outlived its server and has not written to its
 * profile for IDLE_MINUTES is stopped, as a fallback for the idle timeout. A profile
 * is deleted once nothing has it open. Without pgrep (Windows, some containers)
 * there is no safe way to tell, so nothing is stopped or deleted.
 */
export function cleanStaleProfiles(base) {
  if (process.platform === 'win32' || !has('pgrep')) return;
  const uid = String(process.getuid?.() ?? '');
  const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  let entries = [];
  try { entries = fs.readdirSync(base, { withFileTypes: true }); } catch { return; }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const owner = Number(entry.name);
    if (Number.isInteger(owner) && owner > 1 && alive(owner)) continue;
    const profile = path.join(base, entry.name);
    if (idleFor(profile, IDLE_MINUTES)) {
      spawnSync('pkill', ['-u', uid, '-f', '--', `--user-data-dir=${escape(profile)}( |$)`], { stdio: 'ignore' });
    }
    if (spawnSync('pgrep', ['-f', '--', `${escape(profile)}( |$)`], { stdio: 'ignore' }).status === 0) continue;
    fs.rmSync(profile, { recursive: true, force: true });
  }
}

function main() {
  // The server closes its own browser after this long without a tool call; the next
  // call reopens it on the same profile. An env var, not `--idle-timeout`, because an
  // older @playwright/mcp refuses a flag it does not know but ignores the variable.
  process.env.PLAYWRIGHT_MCP_IDLE_TIMEOUT ||= String(IDLE_MINUTES * 60_000);
  // Per user, because the temp folder is shared on Linux.
  const base = path.join(os.tmpdir(), `ua-playwright-${process.getuid?.() ?? os.userInfo().username}`);
  fs.mkdirSync(base, { recursive: true });
  cleanStaleProfiles(base);

  const args = [SERVER, '--user-data-dir', path.join(base, String(process.pid)), '--browser', browserNow(), ...process.argv.slice(2)];
  const child = spawn(process.execPath, args, { stdio: 'inherit', windowsHide: true });
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.on(signal, () => { try { child.kill(signal); } catch { /* already gone */ } });
  }
  child.on('error', (error) => { process.stderr.write(`Could not start the Playwright server: ${error.message}\n`); process.exit(1); });
  child.on('exit', (code, signal) => { process.exit(code ?? (signal ? 1 : 0)); });
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
