// What happened the last time the app started each MCP server, one small file
// per server. The app says only "cannot connect", and a terminal does not have
// the app's PATH or policies, so the check-plugin skill reads these to tell "the app never started it" from "it started and
// failed". Writing one never stops a server.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { installedVersion } from './update-check.mjs';

/** The first folder that can be written is used; a broken UA_HOME is one thing this must report. */
export function startRecordFolders(env = process.env) {
  const home = path.resolve(env.UA_HOME || path.join(os.homedir(), '.unifyapps-solutions'));
  return [path.join(home, 'mcp-starts'), path.join(os.tmpdir(), 'unifyapps-mcp-starts')];
}

function startedBy(env) {
  if (env.CLAUDECODE === '1') return 'claude';
  return env.UA_AGENT || 'unknown';
}

export function startRecord(server, env = process.env) {
  const name = path.basename(String(server ?? 'unknown'));
  const record = { server: name, app: startedBy(env), startedAt: new Date().toISOString(), version: installedVersion(), node: process.version, nodePath: process.execPath, folder: process.cwd(),
    // Apps pass a server only part of the computer's variables; names only, never values.
    proxyVariables: ['HTTPS_PROXY', 'NODE_USE_ENV_PROXY', 'NODE_EXTRA_CA_CERTS', 'NODE_OPTIONS'].filter((key) => env[key]) };
  const save = (patch = {}) => {
    Object.assign(record, patch);
    if (env.UA_CHECKING === '1') return;
    for (const folder of startRecordFolders(env)) {
      try {
        fs.mkdirSync(folder, { recursive: true, mode: 0o700 });
        fs.writeFileSync(path.join(folder, `${name}.json`), JSON.stringify(record), { mode: 0o600 });
        return;
      } catch { /* the next folder */ }
    }
  };
  save();
  return { save, failed: (step, error) => save({ problem: { step, code: error?.code ?? null, message: String(error?.message ?? error).slice(0, 500), at: new Date().toISOString() } }) };
}

/** Every server's newest record. */
export function readStartRecords(env = process.env) {
  const newest = new Map();
  for (const folder of startRecordFolders(env)) {
    let files = [];
    try { files = fs.readdirSync(folder).filter((file) => file.endsWith('.json')); } catch { continue; }
    for (const file of files) {
      try {
        const record = JSON.parse(fs.readFileSync(path.join(folder, file), 'utf8'));
        if (!(newest.get(record.server)?.startedAt >= record.startedAt)) newest.set(record.server, record);
      } catch { /* half written */ }
    }
  }
  return [...newest.values()];
}
