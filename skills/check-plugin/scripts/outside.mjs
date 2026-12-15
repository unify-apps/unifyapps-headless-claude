// What UnifyApps Headless uses and did not write, tried on this computer: the
// programs and web addresses in scripts/lib/outside-needs.mjs, and the store the
// sign-in is kept in. Each fails only for what stops the plugin; what one part
// alone needs is named in `found`.
import fs from 'node:fs';
import path from 'node:path';

const WINDOWS = process.platform === 'win32';
const stopsAll = (need) => need.stops === 'everything' || (need.stops === 'setup' && !need.instead);

/** A full path that exists, or a name on PATH. */
export function onPath(name, env = process.env) {
  if (path.isAbsolute(name)) return fs.existsSync(name);
  const ends = WINDOWS && !path.extname(name) ? String(env.PATHEXT || '.EXE;.CMD;.BAT').split(';').filter(Boolean) : [''];
  return String(env.PATH ?? env.Path ?? '').split(path.delimiter).filter(Boolean)
    .some((dir) => ends.some((end) => fs.existsSync(path.join(dir, `${name}${end}`))));
}

export function programsStep({ works, fails }, programs, platform = process.platform) {
  // Node has its own step. On Windows the hooks start with PowerShell, not bash. `who` marks what only our own team runs.
  const wanted = Object.entries(programs).filter(([name, need]) => name !== 'node' && need.stops !== 'nothing' && !need.who
    && (!need.only || need.only === platform) && !(name === 'bash' && platform === 'win32'));
  const missing = wanted.filter(([name]) => !onPath(name));
  const list = (items) => items.map(([name, need]) => `${name} (${need.use}${need.step ? `: ${need.step}` : ''})`).join(', ');
  const stopping = missing.filter(([, need]) => stopsAll(need)), rest = missing.filter(([, need]) => !stopsAll(need));
  const also = rest.length ? ` Missing, so only these parts do not work: ${list(rest)}.` : '';
  if (stopping.length) return fails('PROGRAM_MISSING', `Missing: ${list(stopping)}.${also}`, 'IT', `Install ${stopping.map(([name]) => name).join(', ')}, and let this person run it.`);
  return works(`${wanted.length - missing.length} of ${wanted.length} are here.${also}`);
}

/** Asks one address the way the plugin's own Node code does. Answers null when it is open, else what is wrong. */
export async function askHost(host, { ask, good }, request = fetch) {
  try {
    const response = await request(`https://${host}${ask}`, { redirect: 'manual', signal: AbortSignal.timeout(15_000) });
    if (response.status === 407) return { code: 'PROXY_SIGN_IN', why: 'the company proxy asks for a sign-in (HTTP 407)' };
    // A company block page is a web page; an open address answers what `good` names, or anything else.
    if (good ? !good.includes(response.status) : /text\/html/u.test(response.headers.get('content-type') ?? '')) return { code: 'BLOCKED', why: `something else answered for it (HTTP ${response.status})` };
    return null;
  } catch (error) {
    const code = error?.cause?.code ?? error?.name ?? 'unknown';
    return { code: /CERT|SIGNATURE|SELF_SIGNED/u.test(code) ? 'CERTIFICATE' : 'NOT_REACHED', why: `it could not be reached (${code})` };
  }
}

export async function websitesStep({ works, fails }, hosts, request = fetch) {
  const asked = Object.entries(hosts).filter(([, need]) => need.ask);
  const problems = await Promise.all(asked.map(([host, need]) => askHost(host, need, request)));
  const blocked = asked.map(([host, need], i) => [host, need, problems[i]]).filter(([, , problem]) => problem);
  const list = (items) => items.map(([host, need, problem]) => `${host} (${problem.code}, ${problem.why}; used for ${need.use}${need.instead ? `, and ${need.instead} stands in` : ''})`).join('; ');
  const stopping = blocked.filter(([, need]) => stopsAll(need)), rest = blocked.filter(([, need]) => !stopsAll(need));
  const also = rest.length ? ` Blocked, so only these parts do not work: ${list(rest)}.` : '';
  if (stopping.length) return fails('WEBSITE_BLOCKED', `Blocked: ${list(stopping)}.${also}`, 'IT', `Allow ${stopping.map(([host]) => `https://${host}`).join(', ')}.`);
  return works(`${asked.length - blocked.length} of ${asked.length} open.${also}`);
}

/** Saves, reads and removes a made-up sign-in, as signing in does. */
export function signInStoreStep({ works, fails }, store, name = `check-plugin-${process.pid}.invalid`) {
  if (!store) return works('The sign-in is kept in a private file: UnifyApps Headless uses no secret store on this computer.');
  const value = `check${process.pid}`;
  try {
    if (!store.write(name, value)) return works(`${store.label} did not take a test value, so the sign-in is kept in a private file.`);
    if (store.read(name) !== value) return fails('SIGN_IN_STORE', `${store.label} took a test value and did not give it back.`, 'you', 'Unlock the Keychain or sign-in store of this computer, then run the check again.');
    return works(`${store.label[0].toUpperCase()}${store.label.slice(1)} saved a test value and gave it back.`);
  } catch (error) {
    return fails('SIGN_IN_STORE', `${store.label}: ${error.details?.reason ?? error.message}`, 'you', 'Unlock the Keychain or sign-in store of this computer, then run the check again. If it stays, ask IT to let this person use it.');
  } finally {
    try { store.remove(name); } catch { /* never saved */ }
  }
}
