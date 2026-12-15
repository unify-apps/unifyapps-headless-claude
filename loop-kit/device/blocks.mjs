// Calls into the device pool's CLI (loop-kit/device/pool/device-pool.mjs). Tests swap it: LOOPS_DEVICE_POOL=<script.mjs>.
// Copied from the loop orchestrator's lib/blocks.mjs (devicePool); ua and blockError come from loop-kit/run.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { blockError, ua, parseJsonOut } from '../run/ua-cli.mjs';
import { missing } from '../run/output.mjs';
import { BLOCKS } from './paths.mjs';

export { blockError, ua };

/** device-pool <args> --json with LOOPS_HOME set. { status, json, stdout, stderr }. */
export function devicePool(args, { home, json = true, session, timeout = 30 * 60_000, showProgress = false } = {}) {
  const script = process.env.LOOPS_DEVICE_POOL || BLOCKS.devicePool;
  if (!fs.existsSync(script)) throw missing(`device-pool is not at ${script} (the native-device-pool skill is missing from this plugin)`);
  const full = [...args, ...(session ? ['--session', session] : []), ...(json ? ['--json'] : [])];
  const result = spawnSync(process.execPath, [script, ...full], {
    encoding: 'utf8', timeout, maxBuffer: 64 << 20,
    env: { ...process.env, ...(home ? { LOOPS_HOME: home } : {}) },
    stdio: ['ignore', 'pipe', showProgress ? 'inherit' : 'pipe'],
  });
  return { status: result.status ?? 1, json: json ? parseJsonOut(result.stdout) : null, stdout: result.stdout ?? '', stderr: result.stderr ?? (result.error?.message ?? ''), args: full };
}
