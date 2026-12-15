// Where things are: the plugin root, LOOPS_HOME, the solution folder and a run folder, plus small JSON helpers.
// Copied from the loop orchestrator's lib/paths.mjs, without the block-script paths (BLOCKS, UA: the device pool
// and the UnifyApps Headless CLI are reached through ua-cli.mjs and the device helpers) and the iOS runtime. Two differences:
// pluginVersion reads package.json, which every harness's package keeps at the same version; and loopsHome does not
// make the one-time move from ~/.agentic-loops, which belongs to native-device-pool (its first call still makes it).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fs.realpathSync(fileURLToPath(import.meta.url)));

/** The plugin root: loop-kit/run → ../.. */
export const PLUGIN_ROOT = path.resolve(here, '..', '..');
/** The report templates (loop-kit/templates). */
export const TEMPLATES_DIR = path.join(PLUGIN_ROOT, 'loop-kit', 'templates');

export function pluginVersion(root = PLUGIN_ROOT) {
  const manifest = readJson(path.join(root, 'package.json'));
  return typeof manifest?.version === 'string' ? manifest.version : null;
}

export const homeDir = (env) => env.HOME || os.homedir();

/** `LOOPS_HOME`, else `${UA_HOME:-~/.unifyapps-solutions}/loops`. Resolves only. */
export function loopsHomePath(env = process.env) {
  if (env.LOOPS_HOME) return path.resolve(env.LOOPS_HOME);
  const base = env.UA_HOME || path.join(homeDir(env), '.unifyapps-solutions');
  return path.join(path.resolve(base), 'loops');
}

/** LOOPS_HOME. Resolves only: the move from ~/.agentic-loops is native-device-pool's (see the header). */
export async function loopsHome(env = process.env) {
  return loopsHomePath(env);
}

/** The solution folder: --solution, else the nearest folder up from cwd holding .nebula/, else cwd. */
export function solutionDir(flag, cwd = process.cwd()) {
  if (flag) return path.resolve(flag);
  let dir = path.resolve(cwd);
  for (;;) {
    if (fs.existsSync(path.join(dir, '.nebula'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return path.resolve(cwd);
    dir = parent;
  }
}

export const RUN_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/u;

export function runsDir(solution) {
  return path.join(solution, '.nebula', 'loops', 'runs');
}

/**
 * A run folder from --run (an id or a folder path) or LOOPS_RUN_ID.
 * Returns { id, dir } or null when neither is given.
 */
export function resolveRun({ run, solution }, env = process.env) {
  const token = run ?? env.LOOPS_RUN_ID ?? null;
  if (!token) return null;
  if (token.includes('/') || token.startsWith('.')) {
    const dir = path.resolve(token);
    return { id: path.basename(dir), dir };
  }
  if (!RUN_ID_PATTERN.test(token)) throw Object.assign(new Error(`run id "${token}" may hold only letters, digits, ".", "_" and "-"`), { usage: true });
  return { id: token, dir: path.join(runsDir(solution), token) };
}

export function readJson(file, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

export function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`);
  fs.renameSync(tmp, file);
}

export function writeText(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, file);
}

/** Lines of a JSONL file; a bad line is skipped, never fatal (a log is not a strict format). */
export function readJsonl(file) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    return [];
  }
  const out = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    try {
      out.push(JSON.parse(line));
    } catch {
      // skip
    }
  }
  return out;
}

/** config.json in LOOPS_HOME, shared with device-pool. Read-only here. */
export function readLoopsConfig(home) {
  const config = readJson(path.join(home, 'config.json'), {});
  return config && typeof config === 'object' && !Array.isArray(config) ? config : {};
}

export function getPath(object, dotted) {
  return dotted.split('.').reduce((value, key) => (value && typeof value === 'object' ? value[key] : undefined), object);
}
