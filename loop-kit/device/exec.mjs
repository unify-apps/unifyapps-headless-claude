// The device layer's outside calls: everything loop-kit/run/exec.mjs gives, plus the runs, ports, local HTTP,
// file times and the Xcode bundle only the device checks use. Copied from the loop orchestrator's lib/exec.mjs.
import fs from 'node:fs';
import net from 'node:net';
import { spawnSync } from 'node:child_process';
import { fake, fakeAnswer, logCall } from '../run/exec.mjs';

export * from '../run/exec.mjs';

/** Run with the terminal attached (installs and builds show their own progress). */
export function runInherit(cmd, args = [], { cwd, env } = {}) {
  logCall(cmd, args);
  const data = fake();
  if (data) {
    const answer = fakeAnswer(data, cmd, args);
    if (answer.stdout) process.stderr.write(answer.stdout);
    return { status: answer.status, missing: answer.missing };
  }
  // stdout of the child goes to our stderr: our stdout stays one clean result.
  const result = spawnSync(cmd, args, { cwd, env, stdio: ['ignore', 2, 2] });
  if (result.error) return { status: result.error.code === 'ENOENT' ? 127 : 1, missing: result.error.code === 'ENOENT', error: result.error.message };
  return { status: result.status ?? 1, missing: false };
}

/** Whether something accepts TCP connections on 127.0.0.1:<port>. */
export function portListening(port, { host = '127.0.0.1', timeout = 300 } = {}) {
  const data = fake();
  if (data) return Promise.resolve(Boolean(data.ports?.[String(port)]));
  return new Promise((resolve) => {
    const socket = net.connect({ port: Number(port), host });
    const done = (value) => {
      socket.destroy();
      resolve(value);
    };
    socket.setTimeout(timeout, () => done(false));
    socket.once('connect', () => done(true));
    socket.once('error', () => done(false));
  });
}

/** GET a local URL: { status, text } or null when nothing answers. */
export async function httpText(url, { timeout = 800 } = {}) {
  const data = fake();
  if (data) {
    const hit = data.http?.[url];
    return hit ? { status: hit.status ?? 200, text: hit.text ?? '' } : null;
  }
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(timeout) });
    return { status: response.status, text: (await response.text()).slice(0, 2000) };
  } catch {
    return null;
  }
}

export function mtimeMs(file) {
  const data = fake();
  if (data && data.mtimes && Object.hasOwn(data.mtimes, file)) return data.mtimes[file];
  try {
    return Math.floor(fs.statSync(file).mtimeMs);
  } catch {
    return null;
  }
}

export function xcodeApp() {
  return process.env.LOOPS_XCODE_APP || '/Applications/Xcode.app';
}
