// The report the check leaves: one JSON file an agent reads and one text file a
// person sends. Both hide sign-ins, emails, the home folder and the user name.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const escaped = (text) => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');

/** Hides by shape alone, for when the plugin's own rules cannot load. */
export const hideLongWords = (text) => text.replace(/(_at|cookie|token|secret|password|key)(["']?\s*[:=]\s*["']?)[^\s"';,]+/giu, '$1$2[REDACTED]').replace(/[A-Za-z0-9_+/=-]{40,}/gu, '[REDACTED]');

function userName() { try { return os.userInfo().username; } catch { return ''; } }

export function hidePrivate(text, { redactSecrets = hideLongWords, home = os.homedir(), user = userName() } = {}) {
  let clean = redactSecrets(text);
  // A home of `/` or none is in every path.
  if (home.length > 1) clean = clean.replaceAll(home, '~').replaceAll(home.replaceAll('\\', '/'), '~');
  if (user.length > 2) clean = clean.replace(new RegExp(`(?<![A-Za-z0-9])${escaped(user)}(?![A-Za-z0-9])`, 'giu'), '<user>');
  return clean.replace(/(https?:\/\/)[^\s/@]+@/gu, '$1').replace(/[\w.+-]+@[\w-]+\.[\w.-]+/gu, '<email>');
}

export function hideAll(value, options) {
  if (typeof value === 'string') return hidePrivate(value, options);
  if (Array.isArray(value)) return value.map((item) => hideAll(item, options));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, hideAll(item, options)]));
  return value;
}

export function reportText({ checkedAt, plugin, complete, count, next, rows, system }) {
  const show = (value) => (Array.isArray(value) ? value.join(', ') || 'none' : String(value));
  return [`UnifyApps Headless ${plugin} check, ${checkedAt}`, Object.entries(count).map(([name, n]) => `${n} ${name}`).join(', '), ...(complete ? [] : ['THE CHECK DID NOT FINISH: the steps after these are missing.']), '',
    'WHAT TO DO', ...(next.length ? next.flatMap((item) => [`${item.order}. ${item.title} (${item.code}). Fix (${item.who}): ${item.fix}`, `   ${item.found}`]) : ['Nothing failed.']), '',
    'THIS COMPUTER', ...Object.entries(system).map(([name, value]) => `${name}: ${show(value)}`), '',
    'EVERY STEP', ...rows.flatMap((row) => [`[${row.result}] ${row.title}${row.code ? ` ${row.code}` : ''}`, `    ${row.found}`]), ''].join('\n');
}

/** Saves both files, already cleaned, in the first folder that can be written; answers their paths, or null. */
export function saveReport(report, folders) {
  for (const folder of folders) {
    const files = { json: path.join(folder, 'check-plugin-report.json'), text: path.join(folder, 'check-plugin-report.txt') };
    try {
      fs.mkdirSync(folder, { recursive: true });
      fs.writeFileSync(files.json, `${JSON.stringify(report, null, 2)}\n`, { mode: 0o600 });
      fs.writeFileSync(files.text, reportText(report), { mode: 0o600 });
      return files;
    } catch { /* the next folder */ }
  }
  return null;
}
