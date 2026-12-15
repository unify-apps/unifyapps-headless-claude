#!/usr/bin/env node
// Breaks one part at a time and expects the check-plugin skill to name it.
// A problem somebody hits that is not in CASES gets a case here
// first, then its step in the check, so it is named the next time.
//
//   node scripts/release/check-plugin-test.mjs
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const CHECK = path.join(ROOT, 'skills/check-plugin/scripts/check-plugin.mjs');
const NETWORK = pathToFileURL(path.join(ROOT, 'scripts/release/check-plugin-test-network.mjs')).href;
const WINDOWS = process.platform === 'win32';
const HOST = 'tenant.example.com';
const SECRET = 'secretcookievalue123';

const signIn = ({ home }) => {
  fs.mkdirSync(path.join(home, 'session/cookies'), { recursive: true });
  fs.writeFileSync(path.join(home, 'session/cookies', HOST), SECRET);
};
const record = (patch) => ({ home }) => {
  fs.mkdirSync(path.join(home, 'mcp-starts'), { recursive: true });
  fs.writeFileSync(path.join(home, 'mcp-starts/object.json'), JSON.stringify({ server: 'object', app: 'claude', startedAt: new Date().toISOString(), version: '0', node: 'v22', ...patch }));
};
const refusal = "You don't have permission to perform this action.";

// [what is broken, the step, its code (null = works), { before, network, env, args, plugin }]
const CASES = [
  ['nothing on this computer', 'servers', null, {}],
  ['the guard', 'guard', null, {}],
  ['a guard that refuses nothing', 'guard', 'GUARD_LETS_THROUGH', { plugin: (copy) => fs.writeFileSync(path.join(copy, 'scripts/tool-guard.mjs'), '') }],
  ['node not on PATH', 'node', 'NODE_NOT_ON_PATH', { env: { PATH: WINDOWS ? 'C:\\Windows\\System32' : '/nowhere', Path: undefined } }],
  ['a plugin file removed', 'files', 'FILES_MISSING', { plugin: (copy) => fs.rmSync(path.join(copy, 'scripts/mcp-bridge.mjs')) }],
  ['a plugin module that does not load', 'servers', 'START_FAILED', { plugin: (copy) => fs.writeFileSync(path.join(copy, 'scripts/lib/destructive.mjs'), 'not code(') }],
  ['the home folder is a file', 'home', 'FOLDER_BLOCKED', { before: ({ home }) => { fs.rmSync(home, { recursive: true }); fs.writeFileSync(home, ''); } }],
  ['sessions.json broken', 'home', 'SAVED_STATE_BROKEN', { before: ({ home }) => fs.writeFileSync(path.join(home, 'sessions.json'), '{bad') }],
  ['a hook script removed', 'files', 'FILES_MISSING', { plugin: (copy) => fs.rmSync(path.join(copy, 'scripts/hooks.mjs')) }],
  ['every program it needs', 'programs', null, {}],
  ...(WINDOWS ? [] : [['bash missing', 'programs', 'PROGRAM_MISSING', { env: { PATH: '/nowhere' } }]]),
  ['every website open', 'websites', null, {}],
  ['a website one part needs blocked', 'websites', null, { network: { github: 'ECONNREFUSED' } }],
  ['a website everything needs blocked', 'websites', 'WEBSITE_BLOCKED', { network: { github: 'ECONNREFUSED' }, plugin: (copy) => {
    const file = path.join(copy, 'scripts/lib/outside-needs.mjs');
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace("'api.github.com': { stops: 'one feature'", "'api.github.com': { stops: 'everything'"));
  } }],
  ['the sign-in kept in a file', 'signin-store', null, {}],
  ...(WINDOWS ? [] : [['the sign-in store cannot be read', 'signin', 'SIGN_IN_READ_FAILED', { env: { PATH: '/nowhere', UA_COOKIE_STORE: 'secret-service' } }]]),
  ['the app never started a server', 'app', 'APP_NEVER_STARTED', {}],
  ['the app started one and said nothing', 'app', 'APP_DID_NOT_CONNECT', { before: record({}) }],
  ['a server failed in the app', 'app', 'SERVER_PROBLEM', { before: record({ connectedAt: 'x', problem: { step: 'list tools', message: 'no' } }) }],
  ['the app\'s old Node met a certificate it does not trust', 'app', 'CERTIFICATE_IN_APP', { before: record({ node: 'v22.8.0', connectedAt: 'x', problem: { step: 'list tools', message: 'x answered with a certificate Node does not trust (SELF_SIGNED_CERT_IN_CHAIN).' } }) }],
  ['the app is connected', 'app', null, { before: record({ connectedAt: 'x' }) }],
  ['not set up', 'tenant', 'NOT_SET_UP', { args: [] }],
  ['company certificate', 'network', 'CERTIFICATE', { network: { tenant: 'SELF_SIGNED_CERT_IN_CHAIN' } }],
  ['a proxy', 'network', 'PROXY', { network: { tenant: 'ECONNREFUSED' }, env: { HTTPS_PROXY: 'http://proxy.example.com:8080' } }],
  ['a proxy that refuses', 'network', 'PROXY_REFUSED', { network: { tenant: 'ECONNREFUSED' }, env: { HTTPS_PROXY: 'http://proxy.example.com:8080', NODE_USE_ENV_PROXY: '1' } }],
  ['a proxy sign-in', 'network', 'PROXY_SIGN_IN', { network: { status: 407 } }],
  ['a wrong or private address', 'network', 'NAME_NOT_FOUND', { network: { tenant: 'ENOTFOUND' }, args: ['--tenant', 'no-such-host.invalid'] }],
  ['the tenant down', 'network', 'TENANT_ERROR', { network: { status: 503 } }],
  ['not signed in', 'signin', 'NOT_SIGNED_IN', {}],
  ['sign-in ended', 'signin', 'AUTH_EXPIRED', { before: signIn, network: { signIn: 'ended' } }],
  ['tenant servers failing', 'tools', 'TOOLS_FAILED', { before: signIn, network: { tools: 'error' } }],
  ['tenant servers empty', 'tools', 'NO_TOOLS', { before: signIn, network: { tools: 'none' } }],
  ['a read refused', 'read', 'READ_FAILED', { before: signIn, network: { call: 'Error: something else' } }],
  ['the feature flag off or the permission missing', 'read', 'PERMISSION_REQUIRED', { before: signIn, network: { call: refusal } }],
  ['all well up to a read', 'read', null, { before: signIn }],
  ['no object without asking', 'create', undefined, { before: signIn }],
  ['a test object', 'create', null, { before: signIn, args: ['--tenant', HOST, '--try-create'] }],
  ['a test object refused', 'create', 'CREATE_REFUSED', { before: signIn, network: { create: { ok: false } }, args: ['--tenant', HOST, '--try-create'] }],
  ['a test object not read back', 'create', 'NOT_READ_BACK', { before: signIn, network: { get: { missing: ['x'] } }, args: ['--tenant', HOST, '--try-create'] }],
  ['a step that hangs', 'read', 'CHECK_HUNG', { before: signIn, network: { hang: true }, env: { UA_CHECK_STEP_MS: '8000' } }],
];

const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ua-connection-')));
let failures = 0;
const say = (ok, name, detail = '') => { if (!ok) failures++; process.stdout.write(`${ok ? 'ok  ' : 'FAIL'}  ${name}${ok ? '' : `\n        ${detail}`}\n`); };
try {
  CASES.forEach(([name, step, code, { before, network = {}, env = {}, args = ['--tenant', HOST], plugin }], i) => {
    const home = path.join(base, `home-${i}`), temp = path.join(base, `temp-${i}`);
    for (const dir of [home, temp]) fs.mkdirSync(dir);
    before?.({ home });
    let check = CHECK;
    if (plugin) {
      const copy = path.join(base, `plugin-${i}`);
      for (const part of ['.claude-plugin', 'scripts', 'skills/check-plugin', 'skills/native-loops/native-device-pool/scripts', 'hooks', 'package.json']) fs.cpSync(path.join(ROOT, part), path.join(copy, part), { recursive: true });
      plugin(copy);
      check = path.join(copy, 'skills/check-plugin/scripts/check-plugin.mjs');
    }
    const all = { ...process.env, NODE_OPTIONS: '', UA_HOME: home, TMPDIR: temp, TEMP: temp, TMP: temp, UA_COOKIE_STORE: 'file', UA_NO_UPDATE_CHECK: '1', UA_CHECK_NO_BROWSER: '1', UA_TEST_NETWORK: JSON.stringify(network) };
    for (const key of ['HTTPS_PROXY', 'https_proxy', 'NODE_USE_ENV_PROXY', 'CLAUDE_CODE_SESSION_ID']) delete all[key];
    if ('Path' in env) for (const key of Object.keys(all)) if (key.toLowerCase() === 'path') delete all[key];
    for (const [key, value] of Object.entries(env)) if (value !== undefined) all[key] = value;
    const result = spawnSync(process.execPath, ['--import', NETWORK, check, ...args, '--json'], { env: all, cwd: temp, encoding: 'utf8', timeout: 120_000 });
    let row;
    try { row = JSON.parse(result.stdout).rows.find((item) => item.step === step); } catch { /* said below */ }
    const want = code === null ? 'works' : code === undefined ? 'not checked' : 'fails';
    let saved = '', named = false;
    for (const folder of [home, temp]) try { saved += fs.readFileSync(path.join(folder, 'check-plugin-report.json'), 'utf8'); named ||= JSON.parse(saved).complete; } catch { /* the other folder */ }
    const leaked = `${result.stdout}${saved}`.includes(SECRET);
    say(row?.result === want && (row.code ?? null) === (code ?? null) && !leaked && named, `${name}: ${step} ${code ?? want}`,
      leaked ? 'the report holds the sign-in' : !named ? 'no finished report was saved' : `got ${JSON.stringify(row)} ${row ? '' : result.stderr.slice(-400)}`);
  });

  // The start on macOS and Linux answers in JSON and saves a report when Node cannot run the check.
  if (!WINDOWS) {
    const scripts = path.join(base, 'scripts-copy'), bin = path.join(base, 'bin');
    fs.cpSync(path.dirname(CHECK), scripts, { recursive: true });
    fs.writeFileSync(path.join(scripts, 'report.mjs'), 'not code(');
    fs.mkdirSync(bin);
    const fakeNode = (text) => () => fs.writeFileSync(path.join(bin, 'node'), `#!/bin/sh\n${text}\n`, { mode: 0o755 });
    for (const [code, folder, before, env] of [
      ['NODE_MISSING', path.dirname(CHECK), () => {}, {}],
      ['NODE_TOO_OLD', path.dirname(CHECK), fakeNode('echo v18.0.0'), {}],
      ['NODE_BLOCKED', path.dirname(CHECK), fakeNode('printf "killed\\033[31m\\"" >&2; exit 126'), {}],
      ['NODE_OPTIONS', path.dirname(CHECK), fakeNode('exit 9'), { NODE_OPTIONS: '--no-such-flag' }],
      ['CHECK_CRASHED', scripts, fakeNode(`exec "${process.execPath}" "$@"`), {}],
    ]) {
      before();
      const home = path.join(base, `sh-${code}`);
      const result = spawnSync('/bin/bash', [path.join(folder, 'check-plugin.sh'), '--json'], { encoding: 'utf8', env: { HOME: base, USER: 'nobody', TMPDIR: base, UA_HOME: home, PATH: `${bin}:/usr/bin:/bin`, ...env } });
      let answer, saved;
      try { answer = JSON.parse(result.stdout); saved = JSON.parse(fs.readFileSync(answer.report.json, 'utf8')); } catch { /* said below */ }
      say(answer?.next[0].code === code && saved?.next[0].code === code, `check-plugin.sh names ${code}`, `${result.stdout.slice(-400)} ${result.stderr.slice(-300)}`);
    }
  }

  // What an app sees of a server in trouble: it connects, and one tool says why.
  const broken = path.join(base, 'not-a-folder');
  fs.writeFileSync(broken, '');
  for (const [server, names] of [['solution', ['connection_problem']], ['object', []]]) {
    const ask = [['initialize', {}], ['tools/list', {}], ['tools/call', { name: 'connection_problem' }]].map(([method, params], i) => JSON.stringify({ jsonrpc: '2.0', id: i + 1, method, params })).join('\n');
    const result = spawnSync(process.execPath, [path.join(ROOT, 'scripts/mcp-bridge.mjs'), `/mcp/${server}`], { input: `${ask}\n`, encoding: 'utf8', timeout: 30_000, env: { ...process.env, UA_HOME: broken, TMPDIR: base, TEMP: base, TMP: base, UA_NO_UPDATE_CHECK: '1' } });
    const replies = new Map(result.stdout.split('\n').filter(Boolean).map((line) => JSON.parse(line)).map((reply) => [reply.id, reply]));
    const tools = replies.get(2)?.result?.tools?.map((tool) => tool.name);
    say(Boolean(replies.get(1)?.result) && JSON.stringify(tools) === JSON.stringify(names), `${server} connects with a broken home folder and lists ${names.length} tool`, `${result.stdout} ${result.stderr.slice(-300)}`);
    const saved = JSON.parse(fs.readFileSync(path.join(base, 'unifyapps-mcp-starts', `${server}.json`), 'utf8'));
    say(Boolean(saved.connectedAt && saved.problem), `${server} recorded its start and its problem`, JSON.stringify(saved));
  }
} finally { fs.rmSync(base, { recursive: true, force: true, maxRetries: 5 }); }
process.stdout.write(failures ? `${failures} failed\n` : 'All connection cases passed\n');
process.exit(failures ? 1 : 0);
