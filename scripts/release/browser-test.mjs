#!/usr/bin/env node
// A browser opens on a computer that blocks npm and Playwright's download, as many
// companies do, and the guard and a server start through a linked folder.
//
//   node scripts/release/browser-test.mjs
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { installedBrowsers } from '../platform/browsers.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');
const WINDOWS = process.platform === 'win32';
const temp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ua-browser-')));
let failures = 0;
const say = (ok, name, detail = '') => { if (!ok) failures++; process.stdout.write(`${ok ? 'ok  ' : 'FAIL'}  ${name}${ok ? '' : `\n        ${detail}`}\n`); };

// Nothing here can reach npm or the download. Chrome on Windows needs the person's own folders.
const env = { ...(WINDOWS ? process.env : { HOME: temp, TMPDIR: process.env.TMPDIR ?? '/tmp' }), [WINDOWS ? 'Path' : 'PATH']: WINDOWS ? `${process.env.SystemRoot}\\System32` : '/usr/bin:/bin', UA_HOME: path.join(temp, 'ua'),
  npm_config_registry: 'http://127.0.0.1:9', PLAYWRIGHT_BROWSERS_PATH: path.join(temp, 'browsers'), PLAYWRIGHT_DOWNLOAD_HOST: 'http://127.0.0.1:9', UA_NO_UPDATE_CHECK: '1' };
const node = (file, args, options = {}) => spawnSync(process.execPath, [file, ...args], { env, cwd: temp, encoding: 'utf8', timeout: 120_000, ...options });
const hello = `${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } } })}\n`;

try {
  const server = node(path.join(ROOT, 'tools/playwright/mcp.cjs'), ['--headless'], { input: hello });
  say(/"name":"Playwright"/u.test(server.stdout), 'the Playwright server answers with no npm', server.stderr);
  if (installedBrowsers().length) {
    const script = path.join(ROOT, 'skills/app-verify/scripts/browser.mjs'), folder = path.join(temp, 'one');
    const opened = node(script, [folder, 'open']);
    const read = node(script, [folder, 'eval', 'async () => {\n  return { more: 2 > 1, text: "a & b" };\n}']);
    node(script, [folder, 'close']);
    say(opened.status === 0 && /"more": true/u.test(read.stdout) && /a & b/u.test(read.stdout), `${installedBrowsers()[0]} opens and reads a page with npm and the download blocked`, `${opened.stderr} ${read.stdout} ${read.stderr}`);
  } else process.stdout.write('skip  no Chrome or Edge here\n');

  const link = path.join(temp, 'plugin');
  fs.symlinkSync(ROOT, link, 'junction');
  const input = JSON.stringify({ hook_event_name: 'PreToolUse', session_id: 'x', agent_type: 'ua:fde-agent', tool_name: 'Write', tool_input: { file_path: path.join(os.homedir(), '.profile'), content: '' }, cwd: temp });
  say(/"deny"/u.test(node(path.join(link, 'scripts/tool-guard.mjs'), [], { input }).stdout), 'the guard refuses through a link');
  say(/"id":1/u.test(node(path.join(link, 'scripts/mcp-bridge.mjs'), ['/mcp/object'], { input: hello }).stdout), 'a server answers through a link');
  const { denyReason } = await import('../tool-guard.mjs');
  const powershell = (command) => denyReason({ agent_type: 'ua:fde-agent', tool_name: 'PowerShell', tool_input: { command } });
  say(powershell('Get-Content C:\\Users\\a\\.ssh\\id_rsa') && powershell('Set-Content -Path C:\\w\\.git\\hooks\\x -Value y') && !powershell('Get-Content C:\\w\\notes.md'), 'the guard covers PowerShell');
} finally {
  try { fs.rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch { /* a browser can hold its folder a moment longer */ }
}
process.stdout.write(failures ? `${failures} failed\n` : 'All passed\n');
process.exit(failures ? 1 : 0);
