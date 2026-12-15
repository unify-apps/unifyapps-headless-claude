/**
 * Whether a local command-line tool this machine's own PATH can reach.
 * Local-only: no tenant, no network, no files written; it looks only in each
 * folder on PATH and in Bun's own install folder. This is the
 * counterpart in spirit to `checkTenantStorage` (storage-check.mjs), which
 * is tenant-record-existence only and knows nothing about tools on this
 * machine — the two are never the same check and must not be conflated.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// PATH is walked here rather than asking `which`: Windows has no `which` unless
// Git's Unix tools are on PATH, so every tool there read as missing. On Windows a
// tool is a file with one of PATHEXT's endings (`bun.exe`), on other systems an
// executable file with the bare name.
const PATH_EXT = '.COM;.EXE;.BAT;.CMD';
function has(tool, { platform = process.platform, env = process.env } = {}) {
  const windows = platform === 'win32';
  const dirs = String(env.PATH ?? env.Path ?? '').split(windows ? ';' : ':').filter(Boolean);
  const names = windows ? String(env.PATHEXT || PATH_EXT).split(';').filter(Boolean).map((ext) => tool + ext.toLowerCase()) : [tool];
  return dirs.some((dir) => names.some((name) => {
    try {
      const file = path.join(dir, name);
      if (!fs.statSync(file).isFile()) return false;
      if (!windows) fs.accessSync(file, fs.constants.X_OK);
      return true;
    } catch { return false; }
  }));
}

/**
 * Whether poppler's PDF tools are on PATH: `pdftoppm` (renders a page to an
 * image) and `pdftotext` (extracts the text). These are the exact names
 * Claude Code's own `Read` names in its error when a PDF is too long to read
 * directly, so setup can tell the person up front whether a long PDF
 * requirements file will actually be readable, rather than only discovering
 * it mid-task.
 */
export function pdfToolsPresence() {
  return { pdftoppm: has('pdftoppm'), pdftotext: has('pdftotext') };
}

/**
 * Whether Bun, which a code app's local build needs, is on this machine:
 * `onPath` when PATH reaches it, `path` for where it is (PATH first, then
 * Bun's own install folder `~/.bun/bin`, which a fresh install does not add
 * to PATH; `bun.exe` on Windows), and `present` when either holds. Detection
 * only: UnifyApps Headless never installs it.
 */
export function bunPresence(home = os.homedir(), { platform = process.platform, env = process.env } = {}) {
  if (has('bun', { platform, env })) return { present: true, onPath: true, path: 'bun' };
  const own = path.join(home, '.bun', 'bin', platform === 'win32' ? 'bun.exe' : 'bun');
  const there = fs.existsSync(own);
  return { present: there, onPath: false, path: there ? own : null };
}

/** True only when both poppler tools are present. */
export function hasPdfTools() {
  const presence = pdfToolsPresence();
  return presence.pdftoppm && presence.pdftotext;
}
