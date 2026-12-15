// Calls into UnifyApps Headless's own CLI (scripts/ua.mjs, run with this node), and the one error a failed call
// becomes. Copied from the loop orchestrator's lib/blocks.mjs (ua, blockError) and lib/impact.mjs (cliFailure),
// without the device-pool call. Tests swap the CLI: LOOPS_UA_CLI=<script.mjs> (run with this node).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { EXIT, LoopsError, missing } from './output.mjs';
import { PLUGIN_ROOT } from './paths.mjs';

const UA = {
  cli: path.join(PLUGIN_ROOT, 'scripts', 'ua.mjs'),
};

export function parseJsonOut(text) {
  const trimmed = String(text ?? '').trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed);
  } catch {
    // a status line after the JSON
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

/** One error line out of a failed block call. */
export function blockError(result) {
  const data = result.json;
  return data?.error?.message ?? data?.message ?? (String(result.stderr || result.stdout).trim().split('\n').filter(Boolean).at(-1) ?? `exit ${result.status}`);
}

/** UnifyApps Headless's CLI: `node ua.mjs <args> --json` in the solution folder, with the Node that runs this. */
export function ua(args, { cwd, session, timeout = 120_000 } = {}) {
  const override = process.env.LOOPS_UA_CLI;
  const full = [...args, ...(session ? ['--session', session] : []), '--json'];
  let command;
  let argv;
  if (override) {
    command = process.execPath;
    argv = [override, ...full];
  } else {
    if (!fs.existsSync(UA.cli)) throw missing(`UnifyApps Headless's CLI is not at ${UA.cli}`);
    command = process.execPath;
    argv = [UA.cli, ...full];
  }
  const result = spawnSync(command, argv, { cwd, encoding: 'utf8', timeout, maxBuffer: 256 << 20, stdio: ['ignore', 'pipe', 'pipe'] });
  const json = parseJsonOut(result.stdout);
  // The one-line status rides in the payload now; stderr carries only warnings.
  const message = json?.error?.message ?? json?.message
    ?? (String(result.stderr ?? '').trim().split('\n').filter(Boolean).at(-1) ?? '');
  return { status: result.status ?? 1, json, message, stdout: result.stdout ?? '' };
}

export function cliFailure(result, what) {
  const error = result.json?.error;
  const code = error?.code ?? null;
  const message = error?.message ?? (result.message || `exit ${result.status}`);
  if (code === 'NOT_STARTED' || code === 'NO_SOLUTION') return missing(`${what}: this folder is not a set-up UnifyApps Headless solution (${message})`);
  return new LoopsError(`${what} failed: ${message}`, { exit: code === 'USAGE' ? EXIT.MISSING : EXIT.FAIL, code: code ?? 'UA_FAILED' });
}
