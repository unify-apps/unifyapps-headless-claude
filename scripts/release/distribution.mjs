import fs from 'node:fs';
import path from 'node:path';
import { setCatalogueSource } from './versions.mjs';
import { fillNames, placeholdersIn } from '../../loop-kit/engine/lib/harness-names.mjs';

// Only product files belong in a release. Never copy a working tree wholesale.
const entries = [
  '.claude-plugin', '.mcp.json', 'agents',
  'hooks', 'skills', 'loops', 'loop-kit', 'scripts', 'tools/playwright',
  'README.md', 'LICENSE', 'getting_started.md', 'CHANGELOG.md', 'SECURITY.md', 'package.json', 'setup.sh', 'install.sh', 'install.ps1',
];
const excluded = new Set(['.git', '.claude', '.agents', '.unify', '.nebula', 'UnifyApps Headless', 'node_modules', '.DS_Store', 'dist']);

// The harness a release is made for. loop-kit's shared texts are filled with this adapter's names when they are copied.
export const HARNESS = 'claude-code';

/** One harness's names, from its adapter's names.json. */
export function harnessNames(root, harness = HARNESS) {
  return JSON.parse(fs.readFileSync(path.join(root, 'loop-kit', 'adapters', harness, 'names.json'), 'utf8'));
}

/** loop-kit's texts outside the adapters, as paths from the root: the ones that may hold placeholders. */
export function sharedTexts(root) {
  const walk = (dir) => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return rel === 'loop-kit/adapters' ? [] : walk(rel);
    return entry.name.endsWith('.md') ? [rel] : [];
  });
  return walk('loop-kit');
}

/** A loop-kit text as the harness's agent reads it once installed: every placeholder filled. */
export function filledText(root, rel, harness = HARNESS) {
  return fillNames(fs.readFileSync(path.join(root, rel), 'utf8'), harnessNames(root, harness), rel);
}

/** Fills every placeholder in the copied loop-kit texts. Throws on one the harness's names cannot fill. */
function fillSharedTexts(source, destination, harness) {
  const names = harnessNames(source, harness);
  for (const rel of sharedTexts(destination)) {
    const file = path.join(destination, rel);
    const text = fs.readFileSync(file, 'utf8');
    if (placeholdersIn(text).length) fs.writeFileSync(file, fillNames(text, names, rel));
  }
}

export function copyDistribution(source, destination, { harness = HARNESS } = {}) {
  fs.mkdirSync(destination, { recursive: true });
  for (const entry of entries) {
    const from = path.join(source, entry);
    if (!fs.existsSync(from)) throw new Error(`Release file is missing: ${entry}`);
    fs.mkdirSync(path.dirname(path.join(destination, entry)), { recursive: true });
    fs.cpSync(from, path.join(destination, entry), {
      recursive: true,
      filter(file) {
        const name = path.basename(file);
        if (excluded.has(name) || name.startsWith('.env') || name.endsWith('.log') || name.endsWith('.zip')) return false;
        if (fs.lstatSync(file).isSymbolicLink()) throw new Error(`Release files must not be symlinks: ${file}`);
        return true;
      },
    });
  }
  // A copy installs from itself: its catalogue names its own folder, not a GitHub tag.
  setCatalogueSource(destination, null);
  fillSharedTexts(source, destination, harness);
}
