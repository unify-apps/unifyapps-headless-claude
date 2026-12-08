import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

/** The names `name` may have on disk: on Windows, each PATHEXT ending (`claude.cmd`, `node.exe`). */
export function executableNames(name, platform = process.platform, pathext = process.env.PATHEXT) {
  if (platform !== 'win32' || path.extname(name)) return [name];
  const endings = String(pathext || '.COM;.EXE;.BAT;.CMD').split(';').filter(Boolean);
  return [...endings.map((ending) => `${name}${ending.toLowerCase()}`), name];
}

/** The first executable named `name` on PATH, then in `extraDirs`, or null. */
export function which(name, extraDirs = []) {
  const dirs = [...String(process.env.PATH ?? '').split(path.delimiter), ...extraDirs].filter(Boolean);
  for (const dir of dirs) {
    for (const candidate of executableNames(name)) {
      const file = path.join(dir, candidate);
      try {
        fs.accessSync(file, fs.constants.X_OK);
        if (fs.statSync(file).isFile()) return file;
      } catch { /* not here */ }
    }
  }
  return null;
}

/** Windows runs a `.cmd` or `.bat` file only through cmd.exe, and Node refuses
 * to start one without a shell, so it gets one, with every word quoted. */
const needsShell = (file) => process.platform === 'win32' && /\.(?:cmd|bat)$/iu.test(file);
const cmdQuote = (word) => `"${String(word).replace(/"/gu, '""')}"`;

/** Runs a command and returns its stdout; throws with its stderr on failure. */
export function run(file, args, { cwd, input } = {}) {
  const shell = needsShell(file);
  try {
    return execFileSync(shell ? cmdQuote(file) : file, shell ? args.map(cmdQuote) : args, {
      cwd, input, encoding: 'utf8', stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'], timeout: 300_000, shell, windowsHide: true,
    });
  } catch (error) {
    const detail = String(error?.stderr || error?.stdout || error?.message || error).trim().split('\n').slice(-5).join('\n');
    throw new Error(`${path.basename(file)} ${args.join(' ')} failed: ${detail}`);
  }
}

/** The first line `<file> --version` prints, or null when the file does not run. */
export function versionOf(file) {
  try { return run(file, ['--version']).trim().split('\n')[0] || null; } catch { return null; }
}

/** Writes through a temp file renamed into place, so a reader never sees half a file. */
export function writeFileAtomic(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temp, text);
  fs.renameSync(temp, file);
}

export const home = () => os.homedir();
