#!/usr/bin/env node
// The file changes of one release, run by .github/workflows/publish.yml; the
// workflow does the git and GitHub steps around it.
//
//   node scripts/release/publish.mjs prepare [--force] [--message "<one line>"]
//        [--previous-min <version>] [--dry-run]
//
// A release ships the version package.json already names. It refuses when that
// version already has a tag: raise the version in a pull request first. It
// points the catalogue at the new tag, names the CHANGELOG's "Unreleased"
// section after the version, and writes dist/release.json and dist/notes.md.
// It prints { version, tag }.
//
// minRequiredVersion is this version when --force is given, else the previous
// release's, so a normal release never lifts a forced one.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseVersion, readVersions, setCatalogueSource } from './versions.mjs';
import { writeMcpJson } from './mcp-json.mjs';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

/** The version to release: the one package.json names, when no tag has it yet. */
export function releaseVersion({ tags, current }) {
  const parsed = parseVersion(current);
  if (!parsed || parsed.pre) throw new Error(`package.json must name a plain version such as 1.2.3, not ${current}.`);
  if (tags.includes(`v${current}`)) throw new Error(`v${current} is already released. Raise the version in a pull request first.`);
  return current;
}

/** The CHANGELOG's "## Unreleased" section, renamed to the version. Returns its text, for the release notes. */
export function nameUnreleased(text, version) {
  const match = /^## Unreleased\n([\s\S]*?)(?=^## |(?![\s\S]))/mu.exec(text);
  if (!match) return { text: text.replace(/^(# Changelog\n\n[^\n]*\n)/u, `$1\n## ${version}\n\nMaintenance release.\n`), notes: 'Maintenance release.' };
  return { text: text.replace(/^## Unreleased$/mu, `## ${version}`), notes: match[1].trim() };
}

function args(argv) {
  const out = { force: false, message: '', previousMin: '0.0.0', dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--force') out.force = true;
    else if (arg === '--dry-run') out.dryRun = true;
    else if (arg === '--message') out.message = argv[++i] ?? '';
    else if (arg === '--previous-min') out.previousMin = argv[++i] || '0.0.0';
    else throw new Error(`Unknown option: ${arg}`);
  }
  if (!parseVersion(out.previousMin)) throw new Error(`--previous-min is not a version: ${out.previousMin}`);
  return out;
}

export function prepare(root, options, tags = execFileSync('git', ['tag', '-l', 'v*'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean)) {
  const versions = readVersions(root);
  const current = versions['package.json'];
  const differ = Object.entries(versions).filter(([, v]) => v !== current);
  if (differ.length) throw new Error(`The version files disagree: ${JSON.stringify(versions)}`);
  const version = releaseVersion({ tags, current });
  const tag = `v${version}`;
  const minRequiredVersion = options.force ? version : options.previousMin;
  const release = { version, minRequiredVersion, ...(options.message ? { message: options.message } : {}) };
  let notes = 'Maintenance release.';
  if (!options.dryRun) {
    setCatalogueSource(root, tag);
    writeMcpJson(root);
    const changelog = path.join(root, 'CHANGELOG.md');
    const named = nameUnreleased(fs.readFileSync(changelog, 'utf8'), version);
    fs.writeFileSync(changelog, named.text);
    notes = named.notes;
    if (options.force) notes = `**Required update.** Copies older than ${version} stop calling the tenant until they update.${options.message ? ` ${options.message}` : ''}\n\n${notes}`;
    fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
    fs.writeFileSync(path.join(root, 'dist', 'release.json'), `${JSON.stringify(release, null, 2)}\n`);
    fs.writeFileSync(path.join(root, 'dist', 'notes.md'), `${notes}\n`);
  }
  return { version, tag, release };
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, ...rest] = process.argv.slice(2);
  if (command !== 'prepare') { console.error('Usage: publish.mjs prepare [--force] [--message "..."] [--previous-min <version>] [--dry-run]'); process.exit(2); }
  try { console.log(JSON.stringify(prepare(ROOT, args(rest)))); }
  catch (error) { console.error(error.message); process.exit(1); }
}
