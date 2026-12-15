// The device layer's paths: everything loop-kit/run/paths.mjs gives, plus the device pool's scripts, the iOS runtime,
// and LOOPS_HOME after the one-time move from ~/.agentic-loops, which the device pool owns. Copied from the loop
// orchestrator's lib/paths.mjs (BLOCKS points at loop-kit/device/pool instead of native-device-pool).
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { PLUGIN_ROOT, getPath, homeDir, loopsHomePath } from '../run/paths.mjs';

export * from '../run/paths.mjs';

/** The folder of the loops command (loop-kit/loops.mjs): the fix commands the device checks print run it. */
export const SCRIPTS_DIR = path.join(PLUGIN_ROOT, 'loop-kit');

/** The block scripts the device commands wrap: the device pool, in loop-kit/device/pool. */
export const BLOCKS = {
  devicePool: path.join(PLUGIN_ROOT, 'loop-kit', 'device', 'pool', 'device-pool.mjs'),
  home: path.join(PLUGIN_ROOT, 'loop-kit', 'device', 'pool', 'lib', 'home.mjs'),
};

/**
 * LOOPS_HOME, after the one-time move from ~/.agentic-loops. The move belongs to
 * native-device-pool (lib/home.mjs); it runs here first because this CLI may be the first
 * thing to write into the new folder, and a folder that exists blocks the move.
 */
export async function loopsHome(env = process.env) {
  const target = loopsHomePath(env);
  if (env.LOOPS_HOME) return target;
  const legacy = path.join(homeDir(env), '.agentic-loops');
  if (!fs.existsSync(target) && fs.existsSync(legacy)) {
    try {
      const mod = await import(pathToFileURL(BLOCKS.home).href);
      if (typeof mod.migrateLegacyHome === 'function') mod.migrateLegacyHome({ from: legacy, to: target });
    } catch {
      // native-device-pool is not beside us: the next device-pool call moves it
    }
  }
  return target;
}

export function legacyHomePending(env = process.env) {
  if (env.LOOPS_HOME) return false;
  return fs.existsSync(path.join(homeDir(env), '.agentic-loops')) && !fs.existsSync(loopsHomePath(env));
}

/** The wanted iOS runtime version (config ios.runtime, default 18.6). */
export function wantedRuntime(config) {
  const value = getPath(config, 'ios.runtime');
  return typeof value === 'string' && /^\d+\.\d+$/u.test(value) ? value : '18.6';
}
