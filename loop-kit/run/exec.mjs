// Every outside command and clock read loop-kit makes goes through here, so tests can swap the machine for a fake.
// Copied from the loop orchestrator's lib/exec.mjs: the same functions, without the ones only the device checks use
// (inherited runs, ports, local HTTP, file times, the Xcode bundle).
//
//   LOOPS_FAKE_EXEC=<file.json>   commands answer from the file, never from the machine (see the orchestrator's exec.mjs)
//   LOOPS_FAKE_EXEC_LOG=<file>    one line per command run (fake or real), for tests.
//   LOOPS_NOW=<ms|ISO>            the clock.
import fs from 'node:fs';
import path from 'node:path';
import { execFile, spawnSync } from 'node:child_process';

let fakeCache;

export function fake() {
  const file = process.env.LOOPS_FAKE_EXEC;
  if (!file) return null;
  if (fakeCache && fakeCache.file === file) return fakeCache.data;
  let data = {};
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    data = {};
  }
  fakeCache = { file, data };
  return data;
}

export function logCall(cmd, args) {
  const file = process.env.LOOPS_FAKE_EXEC_LOG;
  if (!file) return;
  try {
    fs.appendFileSync(file, `${[cmd, ...args].join(' ')}\n`);
  } catch {
    // a test log is best effort
  }
}

export function fakeAnswer(data, cmd, args) {
  const commands = data.commands ?? {};
  const key = [cmd, ...args].join(' ');
  const hit = Object.hasOwn(commands, key) ? commands[key] : commands[`${cmd} *`];
  if (hit === undefined || hit === null) return { status: 127, stdout: '', stderr: `${cmd}: command not found`, missing: true };
  if (typeof hit === 'string') return { status: 0, stdout: hit, stderr: '', missing: false };
  return { status: hit.status ?? 0, stdout: hit.stdout ?? '', stderr: hit.stderr ?? '', missing: false, timedOut: Boolean(hit.timedOut) };
}

/** Run a command and capture it. Never throws. */
export function run(cmd, args = [], { timeout = 20_000, cwd, env, input } = {}) {
  logCall(cmd, args);
  const data = fake();
  if (data) return fakeAnswer(data, cmd, args);
  const result = spawnSync(cmd, args, { encoding: 'utf8', timeout, cwd, env, input, maxBuffer: 64 << 20, stdio: [input == null ? 'ignore' : 'pipe', 'pipe', 'pipe'] });
  if (result.error) {
    const missing = result.error.code === 'ENOENT';
    return { status: missing ? 127 : 1, stdout: result.stdout ?? '', stderr: result.error.message, missing, timedOut: result.error.code === 'ETIMEDOUT' };
  }
  return { status: result.status ?? 1, stdout: result.stdout ?? '', stderr: result.stderr ?? '', missing: false, timedOut: result.signal === 'SIGTERM' && result.status == null };
}

/** The same as run(), without blocking, so independent probes run side by side. */
export function runAsync(cmd, args = [], { timeout = 20_000, cwd, env } = {}) {
  logCall(cmd, args);
  const data = fake();
  if (data) return Promise.resolve(fakeAnswer(data, cmd, args));
  return new Promise((resolve) => {
    execFile(cmd, args, { encoding: 'utf8', timeout, cwd, env, maxBuffer: 64 << 20 }, (error, stdout, stderr) => {
      if (!error) return resolve({ status: 0, stdout, stderr, missing: false });
      const missing = error.code === 'ENOENT';
      resolve({ status: missing ? 127 : typeof error.code === 'number' ? error.code : 1, stdout: stdout ?? '', stderr: stderr || error.message, missing, timedOut: Boolean(error.killed) });
    });
  });
}

/** The path of a command on PATH, or null. */
export function which(cmd) {
  const data = fake();
  if (data) {
    if (data.which && Object.hasOwn(data.which, cmd)) return data.which[cmd] || null;
    const keys = Object.keys(data.commands ?? {});
    return keys.some((key) => key === cmd || key.startsWith(`${cmd} `)) ? `/fake/bin/${cmd}` : null;
  }
  for (const dir of (process.env.PATH ?? '').split(path.delimiter)) {
    if (!dir) continue;
    for (const name of process.platform === 'win32' ? [`${cmd}.exe`, `${cmd}.cmd`] : [cmd]) {
      const file = path.join(dir, name);
      try {
        fs.accessSync(file, fs.constants.X_OK);
        if (fs.statSync(file).isFile()) return file;
      } catch {
        // next
      }
    }
  }
  return null;
}

export function nowMs() {
  const value = process.env.LOOPS_NOW;
  if (value) {
    const number = Number(value);
    if (Number.isFinite(number)) return number;
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return Date.now();
}

/** The OS, as process.platform names it ('darwin' is macOS); the fake machine's `platform`, else darwin. */
export function osPlatform() {
  const data = fake();
  if (data) return data.platform ?? 'darwin';
  return process.platform;
}

/** Command output is data: control characters and ANSI codes never reach JSON or a line. */
export function clean(text, max = 400) {
  return String(text ?? '')
    .replace(/\u001b\[[0-9;]*[A-Za-z]/gu, '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/gu, '')
    .trim()
    .slice(0, max);
}

export function firstLine(text) {
  return clean(text).split('\n').find((line) => line.trim())?.trim() ?? '';
}
