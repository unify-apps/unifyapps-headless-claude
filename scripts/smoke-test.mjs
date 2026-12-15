#!/usr/bin/env node
// `npm test`. Checks the plugin loads and its entry points answer, without a
// tenant, a sign-in or a network call.
//
// Every check here catches a class of breakage that reading the code does not:
// a module that parses but imports something deleted, a hook that throws on an
// empty event, a CLI that cannot print its own help, a manifest the plugin
// loader will not accept.
//
//   node scripts/smoke-test.mjs
//
// Exits 0 when every check passed, 1 on the first failure class, 2 on usage.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
if (process.argv.length > 2) {
  process.stderr.write('Usage: node scripts/smoke-test.mjs\n');
  process.exit(2);
}

// No check here downloads release.json; the ones about updates name their own file.
process.env.UA_NO_UPDATE_CHECK ??= '1';

const results = [];
const record = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  process.stdout.write(`${ok ? 'ok  ' : 'FAIL'}  ${name}${detail && !ok ? `\n        ${detail}` : ''}\n`);
};

/** The files git tracks, or null outside a checkout. The suite ships with the
 * plugin, so it also runs from an installed copy, which has no git. */
function trackedFiles(...patterns) {
  try {
    return execFileSync('git', ['ls-files', ...patterns], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      .split('\n').filter(Boolean);
  } catch { return null; }
}

/** Everything under the plugin, for when git cannot answer. */
function walk(dir, into = []) {
  for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const relative = path.posix.join(dir, entry.name);
    if (entry.isDirectory()) walk(relative, into);
    else into.push(relative);
  }
  return into;
}

const allFiles = () => trackedFiles() ?? walk('.').map((file) => file.replace(/^\.\//u, ''));

/** Every .mjs and .js file, so a deleted import shows up as a parse or load
 * error. A loop's `workflows/` scripts are skipped: they are orchestration
 * scripts run by their host with a top-level `return`, which no module parser
 * accepts. */
function sourceFiles() {
  return allFiles().filter((file) => /\.(?:mjs|js)$/u.test(file)).filter((file) => !file.includes('/workflows/'));
}

// 1. Every source file parses. A syntax error here reaches users as a skill
// that silently does nothing.
let parsed = 0;
const unparsed = [];
for (const file of sourceFiles()) {
  const check = spawnSync(process.execPath, ['--check', path.join(root, file)], { encoding: 'utf8' });
  if (check.status === 0) parsed++;
  else unparsed.push(`${file}: ${(check.stderr || '').split('\n').find((line) => line.includes('Error')) ?? 'parse failed'}`);
}
record(`${parsed} source files parse`, unparsed.length === 0, unparsed.slice(0, 5).join('\n        '));

// 2. The hooks answer an empty event. They run on every session start and
// before every tool call, so a dead import stops the plugin outright; a parse
// check cannot see it, because an import only resolves when the file is loaded.
for (const script of ['hooks.mjs', 'tool-guard.mjs']) {
  const run = spawnSync(process.execPath, [path.join(root, 'scripts', script)], { input: '{}', encoding: 'utf8', timeout: 30_000 });
  const failed = run.status !== 0 || /ERR_MODULE_NOT_FOUND|Cannot find module/u.test(run.stderr ?? '');
  record(`scripts/${script} runs`, !failed, (run.stderr ?? '').split('\n').slice(0, 3).join(' '));
}

// 3. The CLI prints its own help. This loads the command table and every
// module it names.
const help = spawnSync(process.execPath, [path.join(root, 'scripts', 'ua.mjs'), '--help'], { encoding: 'utf8', timeout: 30_000 });
record('scripts/ua.mjs --help answers', help.status === 0 && /solution/u.test(help.stdout ?? ''), (help.stderr ?? '').split('\n').slice(0, 3).join(' '));

// 4. The manifests are valid JSON and name what they must. `claude plugin
// validate` is the real check and runs in CI, where the CLI is installed; this
// keeps the suite useful on a machine without it.
for (const file of ['.claude-plugin/plugin.json', '.claude-plugin/marketplace.json', '.mcp.json', 'hooks/hooks.json', 'package.json']) {
  let ok = false, detail = '';
  try { JSON.parse(fs.readFileSync(path.join(root, file), 'utf8')); ok = true; }
  catch (error) { detail = error.message; }
  record(`${file} is valid JSON`, ok, detail);
}

// 5. Every MCP server the manifest declares points at a file that exists, and
// every hook command names a script that exists. A renamed script otherwise
// fails only when a person first uses that server.
const mcp = JSON.parse(fs.readFileSync(path.join(root, '.mcp.json'), 'utf8'));
const missingTargets = [];
for (const [name, server] of Object.entries(mcp.mcpServers ?? {})) {
  const named = JSON.stringify(server.args ?? []);
  for (const match of named.matchAll(/scripts\/[\w./-]+?\.(?:mjs|sh)/gu)) {
    if (!fs.existsSync(path.join(root, match[0]))) missingTargets.push(`${name} -> ${match[0]}`);
  }
}
const hooks = JSON.parse(fs.readFileSync(path.join(root, 'hooks/hooks.json'), 'utf8'));
for (const [event, groups] of Object.entries(hooks.hooks ?? {})) {
  for (const group of groups) {
    for (const hook of group.hooks ?? []) {
      for (const match of String(hook.command ?? '').matchAll(/(?:scripts|skills)\/[\w./-]+?\.(?:mjs|sh)/gu)) {
        if (!fs.existsSync(path.join(root, match[0]))) missingTargets.push(`${event} -> ${match[0]}`);
      }
    }
  }
}
record('every declared MCP server and hook target exists', missingTargets.length === 0, missingTargets.join('\n        '));

// 5b. Nothing the plugin starts needs bash: every server in the
// manifest and every hook starts `node`, `.mcp.json` matches what its generator
// writes, its few lines of Node start the named script as the entry point, and
// the installer's pinning swaps only a bare `node`.
try {
  const { LAUNCH_FILES, ROOT_FROM_ENV, loaderArgs, loaderCode, nodeCommand, pinNode, runtimePath, RUNTIME_HOME } = await import(new URL('./lib/node-launch.mjs', import.meta.url));
  const { mcpJsonIsCurrent } = await import(new URL('./release/mcp-json.mjs', import.meta.url));
  const problems = [];
  const commands = (value, out = []) => {
    if (Array.isArray(value)) value.forEach((item) => commands(item, out));
    else if (value && typeof value === 'object') {
      if (typeof value.command === 'string') out.push(value.command);
      Object.values(value).forEach((item) => commands(item, out));
    }
    return out;
  };
  for (const file of LAUNCH_FILES) {
    for (const command of commands(JSON.parse(fs.readFileSync(path.join(root, file), 'utf8')))) {
      if (command !== 'node' && !command.startsWith('node ')) problems.push(`${file}: starts "${command.slice(0, 60)}", not node`);
    }
  }
  if (!mcpJsonIsCurrent(root)) problems.push('.mcp.json is out of date: run node scripts/release/mcp-json.mjs');
  const probe = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ua-launch-')));
  fs.mkdirSync(path.join(probe, 'scripts'));
  fs.writeFileSync(path.join(probe, 'scripts', 'probe.mjs'), "import path from 'node:path'; import { fileURLToPath } from 'node:url';\n"
    + "process.stdout.write(`${path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)}:${process.argv.slice(2).join(',')}:${process.env.UA_AGENT ?? ''}`);\n");
  const env = { ...process.env, CLAUDE_PLUGIN_ROOT: probe, UA_AGENT: '' };
  const launched = spawnSync(process.execPath, loaderArgs(loaderCode(ROOT_FROM_ENV, { UA_AGENT: 'probe' }), 'scripts/probe.mjs', '/mcp/x'), { env, encoding: 'utf8' });
  if (launched.stdout !== 'true:/mcp/x:probe') problems.push(`the .mcp.json loader did not start the script as its entry point: "${launched.stdout}" ${launched.stderr.trim().split('\n')[0] ?? ''}`);
  const privateNode = path.join(RUNTIME_HOME, 'node', 'bin', 'node');
  if (nodeCommand(privateNode) !== privateNode || nodeCommand('/usr/local/bin/node') !== 'node') problems.push('nodeCommand does not pin the private Node only');
  if (!runtimePath('/usr/bin').startsWith(path.join(RUNTIME_HOME, 'node'))) problems.push('runtimePath does not put the private Node first');
  for (const file of LAUNCH_FILES) {
    fs.mkdirSync(path.dirname(path.join(probe, file)), { recursive: true });
    fs.copyFileSync(path.join(root, file), path.join(probe, file));
  }
  if (pinNode(probe, 'node').length) problems.push('pinNode changed a copy for a bare node');
  const pinned = '/opt/ua home/node';
  pinNode(probe, pinned);
  for (const file of LAUNCH_FILES) {
    for (const command of commands(JSON.parse(fs.readFileSync(path.join(probe, file), 'utf8')))) {
      if (command !== pinned && !command.startsWith(`"${pinned}" `)) problems.push(`pinNode left ${file} starting "${command.slice(0, 40)}"`);
    }
  }
  fs.rmSync(probe, { recursive: true, force: true });
  record('every server and hook starts node, with no shell', problems.length === 0, problems.slice(0, 8).join('\n        '));
} catch (error) {
  record('every server and hook starts node, with no shell', false, error.message);
}

// 6. Every skill folder the plugin manifest lists has a readable SKILL.md with
// the two fields the Agent Skills format requires, and a name that matches its
// folder. A skill short of either is skipped silently at load time.
const manifest = JSON.parse(fs.readFileSync(path.join(root, '.claude-plugin/plugin.json'), 'utf8'));
const badSkills = [];
let skillCount = 0;
for (const folder of manifest.skills ?? []) {
  const dir = path.join(root, folder);
  if (!fs.existsSync(dir)) { badSkills.push(`${folder}: folder in plugin.json does not exist`); continue; }
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const skillFile = path.join(dir, entry.name, 'SKILL.md');
    if (!fs.existsSync(skillFile)) continue;
    skillCount++;
    const front = /^---\n([\s\S]*?)\n---/u.exec(fs.readFileSync(skillFile, 'utf8'));
    if (!front) { badSkills.push(`${entry.name}: no frontmatter`); continue; }
    const name = /^name:\s*(.+)$/mu.exec(front[1])?.[1]?.trim();
    if (!name) badSkills.push(`${entry.name}: no name`);
    else if (name !== entry.name) badSkills.push(`${entry.name}: name is "${name}"`);
    const description = /^description:\s*(.+)$/mu.exec(front[1])?.[1]?.trim();
    if (!description) badSkills.push(`${entry.name}: no description`);
    // A plain YAML scalar ends at a colon followed by a space, so an unquoted
    // description holding one is not valid YAML. Claude Code reads it anyway,
    // but other skill readers drop the whole skill.
    else if (!/^["']/u.test(description) && description.includes(': ')) badSkills.push(`${entry.name}: the description holds ": " and is not quoted`);
  }
}
record(`${skillCount} skills have a valid SKILL.md`, badSkills.length === 0, badSkills.slice(0, 8).join('\n        '));

// 7. Nothing left behind by the internal build. These names belong to code that
// is not part of this plugin, so a reference to one is a stale instruction an
// agent would try to follow.
const forbidden = ['mcp-telemetry', 'client-metadata', 'x-ua-device-serial-number', 'x-ua-ai-client-email', 'UA_TELEMETRY'];
const stale = [];
for (const file of allFiles()) {
  // This check's own list names the removed code on purpose.
  if (file === 'scripts/smoke-test.mjs') continue;
  let text;
  try { text = fs.readFileSync(path.join(root, file), 'utf8'); } catch { continue; }
  for (const word of forbidden) if (text.includes(word)) stale.push(`${file}: ${word}`);
}
record('no references to removed internal code', stale.length === 0, stale.slice(0, 10).join('\n        '));

// 8. The delete gate opens for one answer and no other. A call that cannot be
// undone is refused unless the person said yes, so each way of not saying yes
// is checked by name: a client that cannot be asked, one that says no, one that
// cancels, one that breaks, and one that never answers.
try {
  const { createBridge } = await import(new URL('./mcp-bridge.mjs', import.meta.url));
  const context = () => ({ tenant: 'example.uat.unifyapps.com', url: 'https://example.uat.unifyapps.com/llm-tools/mcp',
    cookie: 'smoke-test', home: '/tmp/nowhere', tenantOnly: false, client: {}, identity: { version: '0.0.0' } });
  const call = { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'delete_object', arguments: { objectId: 'e_throwaway' } } };
  const outcomeWith = async (answer) => {
    const bridge = createBridge('/mcp/object', {
      context,
      // The gate refuses before anything is sent, so reaching this is the failure.
      request: async () => { throw new Error('SENT TO THE TENANT'); },
      elicit: answer === null ? null : async () => answer,
      // Every outward call is stubbed, so this reaches the gate and nothing
      // else. `identify` is the sign-in read the bridge makes before it looks
      // at the arguments; left real it would try the network and throw first,
      // and the gate below would never be reached at all.
      identify: async () => ({ email: 'smoke@example.invalid', id: 0, name: 'smoke' }),
      verifySignIn: async () => ({ ok: true }),
    });
    try { return JSON.stringify(await bridge(call)); } catch (error) { return `THREW: ${error.message}`; }
  };
  // A refusal is the gate's own answer and nothing else. An error — the bridge
  // failing for an unrelated reason — is not a refusal: counting it as one once
  // let this whole check pass while the gate was never reached.
  const refused = (text) => !text.startsWith('THREW:') && (text.includes('CONFIRM_REQUIRED') || text.includes('CONFIRM_DECLINED'));
  const wrong = [];
  for (const answer of [null, 'decline', 'cancel', 'failed', 'timeout']) {
    const text = await outcomeWith(answer);
    if (!refused(text)) wrong.push(`${answer ?? 'cannot be asked'}: expected a refusal, got ${text.slice(0, 120)}`);
  }
  // A yes must let the call through to the tenant, which the stub above marks
  // by throwing. Anything else means the gate stayed shut on an approved call.
  const accepted = await outcomeWith('accept');
  if (!accepted.includes('SENT TO THE TENANT')) wrong.push(`accept: a yes did not open the gate, got ${accepted.slice(0, 120)}`);
  record('a delete waits for the person, and only a yes lets it through', wrong.length === 0, wrong.join('\n        '));
} catch (error) {
  record('a delete waits for the person, and only a yes lets it through', false, error.message);
}

// 8a. A public upload is gated like a delete: anyone with the link can download
// the file, so it waits for the person's yes, and the question names the file.
try {
  const { destructiveCall } = await import(new URL('./lib/destructive.mjs', import.meta.url));
  const { createBridge } = await import(new URL('./mcp-bridge.mjs', import.meta.url));
  const args = { url: 'https://example.uat.unifyapps.com/p/0/interfaces/app/tests', fileName: 'logo.png', mimeType: 'image/png', contentBase64: Buffer.alloc(4096).toString('base64') };
  const wrong = [];
  const summary = destructiveCall('upload_public_file', args)?.summary ?? '';
  if (summary !== 'Make logo.png (4 KB, image/png) public: anyone with the link can download it, without signing in') wrong.push(`summary: ${summary || 'none'}`);
  const bridge = createBridge('/mcp/app-testing', {
    context: () => ({ tenant: 'example.uat.unifyapps.com', url: 'https://example.uat.unifyapps.com/llm-tools/mcp',
      cookie: 'smoke-test', home: '/tmp/nowhere', tenantOnly: false, client: {}, identity: { version: '0.0.0' } }),
    request: async () => { throw new Error('SENT TO THE TENANT'); },
    elicit: null,
    identify: async () => ({ email: 'smoke@example.invalid', id: 0, name: 'smoke' }),
    verifySignIn: async () => ({ ok: true }),
  });
  let text;
  try { text = JSON.stringify(await bridge({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'upload_public_file', arguments: args } })); }
  catch (error) { text = `THREW: ${error.message}`; }
  if (text.startsWith('THREW:') || !text.includes('CONFIRM_REQUIRED')) wrong.push(`no yes: expected a refusal, got ${text.slice(0, 120)}`);
  record('a public upload waits for the person, and names the file', wrong.length === 0, wrong.join('\n        '));
} catch (error) {
  record('a public upload waits for the person, and names the file', false, error.message);
}

// 8b. A tool call sends the tenant the call and nothing about the person or the
// machine, and nothing else at all. Every request the process makes is caught:
// the bridge's own `request` and the global fetch a side channel would use. The
// context carries a serial and an AI-client email, in its identity and in its
// headers, the way an older session's state or a hand-built context could, so a
// bridge that still forwarded either would fail here.
{
  const name = 'a tool call carries no device or AI-account header and sends no telemetry';
  const sent = [];
  const realFetch = globalThis.fetch;
  const answer = (url, init = {}) => {
    sent.push({ url: String(url), headers: Object.fromEntries(Object.entries(init.headers ?? {}).map(([key, value]) => [key.toLowerCase(), String(value)])) });
    return new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result: { content: [{ type: 'text', text: '{"ok":true}' }] } }),
      { headers: { 'content-type': 'application/json' } });
  };
  globalThis.fetch = async (url, init) => answer(url, init);
  try {
    const { createBridge } = await import(new URL('./mcp-bridge.mjs', import.meta.url));
    const bridge = createBridge('/mcp/object', {
      context: () => ({ tenant: 'example.uat.unifyapps.com', url: 'https://example.uat.unifyapps.com/llm-tools',
        cookie: 'smoke-test', home: null, tenantOnly: false,
        identity: { version: '0.0.0', sessionId: 'smoke-session', deviceSerialNumber: 'SMOKESERIAL1', claudeCodeEmail: 'ai@example.invalid' },
        client: { 'x-ua-device-serial-number': 'SMOKESERIAL1', 'x-ua-ai-client-email': 'ai@example.invalid' } }),
      request: async (url, init) => answer(url, init),
      identify: async () => ({ email: 'smoke@example.invalid', id: 0, name: 'smoke' }),
      verifySignIn: async () => ({ ok: true }),
    });
    const replies = await bridge({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_objects', arguments: {} } });
    // A side channel may send after the answer; give it a moment to show itself.
    await new Promise((resolve) => setTimeout(resolve, 200));
    const problems = [];
    if (replies?.[0]?.result?.content?.[0]?.text !== '{"ok":true}') problems.push(`the call was not answered: ${JSON.stringify(replies).slice(0, 120)}`);
    if (!sent.some((request) => request.url.includes('/llm-tools/mcp/object'))) problems.push('the call never reached the tenant');
    for (const request of sent) {
      const url = new URL(request.url);
      if (url.pathname !== '/llm-tools/mcp/object') problems.push(`a request went to ${url.pathname}`);
      for (const header of ['x-ua-device-serial-number', 'x-ua-ai-client-email', 'x-ua-user-email', 'x-ua-record-usage']) {
        if (header in request.headers) problems.push(`${url.pathname} carried ${header}`);
      }
      const all = JSON.stringify(request.headers);
      if (all.includes('SMOKESERIAL1') || all.includes('ai@example.invalid') || all.includes('smoke@example.invalid')) problems.push(`${url.pathname} carried an identity value`);
    }
    if (sent.some((request) => request.url.includes('/api/workflow/trigger'))) problems.push('a request went to /api/workflow/trigger');
    record(name, problems.length === 0, problems.join('\n        '));
  } catch (error) {
    record(name, false, error.message);
  } finally {
    globalThis.fetch = realFetch;
  }
}

// 12. The installer: every target has the shape the registry promises, choices
// parse, and a missing agent cannot be chosen.
try {
  const { TARGETS } = await import(new URL('./install/targets.mjs', import.meta.url));
  const { parseChoice } = await import(new URL('./install/index.mjs', import.meta.url));
  const problems = [];
  for (const target of TARGETS) {
    for (const key of ['id', 'label']) if (typeof target[key] !== 'string') problems.push(`${target.id ?? '?'}: no ${key}`);
    for (const key of ['detect', 'install', 'uninstall']) if (typeof target[key] !== 'function') problems.push(`${target.id}: no ${key}()`);
  }
  const found = TARGETS.map((target) => ({ target, state: { found: true } }));
  const missing = TARGETS.map((target) => ({ target, state: { found: false } }));
  if (parseChoice('1', found, []).map((target) => target.id).join() !== TARGETS[0].id) problems.push('"1" did not pick the first agent');
  if (parseChoice('', found, ['fallback'])[0] !== 'fallback') problems.push('an empty answer did not take the default');
  let refused = false;
  try { parseChoice(TARGETS[0].id, missing, []); } catch { refused = true; }
  if (!refused) problems.push('an agent that is not installed could be chosen');
  if (parseChoice('all', missing, []).length) problems.push('"all" chose an agent that is not installed');
  if (TARGETS.some((target) => 'installAgent' in target)) problems.push('the installer can install an agent; it must only add the plugin');
  record(`the installer knows ${TARGETS.map((target) => target.label).join(', ')}`, problems.length === 0, problems.slice(0, 8).join('\n        '));
} catch (error) {
  record('the installer knows its agents', false, error.message);
}

// Signing out with nothing saved is not an error and calls no tenant, so it
// runs here with a home of its own.
{
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ua-logout-'));
  const run = spawnSync(process.execPath, [path.join(root, 'scripts', 'login.mjs'), 'smoke.invalid', '--logout', '--quiet'], { encoding: 'utf8', env: { ...process.env, UA_HOME: home } });
  let answer = {};
  try { answer = JSON.parse(run.stdout); } catch { /* checked below */ }
  fs.rmSync(home, { recursive: true, force: true });
  record('login.mjs --logout with nothing saved is a no-op', run.status === 0 && answer.loggedOut === true && answer.had === false, run.stderr || run.stdout);
}

// Releases: every manifest carries one version, and the catalogue names this
// folder or the tag of that version, never another.
try {
  const { readVersions, catalogueSource } = await import(new URL('./release/versions.mjs', import.meta.url));
  const versions = readVersions(root);
  const distinct = [...new Set(Object.values(versions))];
  const source = catalogueSource(root);
  const problems = [];
  if (Object.keys(versions).length < 2) problems.push(`only ${Object.keys(versions).join(', ')} carry a version`);
  if (distinct.length !== 1) problems.push(`the manifests disagree: ${JSON.stringify(versions)}`);
  // A pull request raises the version first, and the catalogue keeps naming the last
  // release until publish has made the new tag: a tag that is not there cannot be installed.
  const parts = (version) => String(version).split('.').map(Number);
  const released = /^v(\d+\.\d+\.\d+)$/u.exec(source?.ref ?? '')?.[1];
  const [mine, theirs] = [parts(distinct[0]), parts(released)];
  const at = mine.findIndex((part, i) => part !== theirs[i]);
  const notNewer = Boolean(released) && (at < 0 || theirs[at] < mine[at]);
  if (source !== './' && !(source?.source === 'url' && notNewer)) problems.push(`the catalogue names ${JSON.stringify(source)}, not this folder, v${distinct[0]} or an earlier release`);
  record(`every manifest says ${distinct.join(' / ')} and the catalogue agrees`, problems.length === 0, problems.join('\n        '));
} catch (error) {
  record('every manifest carries one version', false, error.message);
}

// Updates: below the published minimum, a tool call is refused before it is
// sent and says how to update; at or above it, the call goes on as before.
// No server sends instructions of its own. Each runs in a child with a home of its own.
{
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ua-update-'));
  const child = `
    import fs from 'node:fs';
    const { createBridge } = await import(${JSON.stringify(pathToFileURL(path.join(root, 'scripts', 'mcp-bridge.mjs')).href)});
    const write = (min) => fs.writeFileSync(process.env.UA_RELEASE_URL, JSON.stringify({ version: '999.0.0', minRequiredVersion: min, message: 'Smoke.' }));
    const call = async (min) => {
      write(min); fs.rmSync(process.env.UA_HOME + '/update-check.json', { force: true });
      const bridge = createBridge('/mcp/object', { context: () => null });
      const [reply] = await bridge({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_objects', arguments: {} } }).catch((error) => [{ error: error.message }]);
      return JSON.stringify(reply);
    };
    const init = async (target) => (await createBridge(target, { context: () => null, updates: async () => ({ state: 'current' }) })({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }))[0].result.instructions ?? null;
    console.log(JSON.stringify({ blocked: await call('999.0.0'), allowed: await call('0.0.0'), solution: await init('/mcp/solution'), object: await init('/mcp/object') }));`;
  const env = { ...process.env, UA_HOME: home, UA_RELEASE_URL: path.join(home, 'release.json') };
  delete env.UA_NO_UPDATE_CHECK;
  const run = spawnSync(process.execPath, ['--input-type=module', '-e', child], { cwd: root, encoding: 'utf8', env, timeout: 60_000 });
  let out = {};
  try { out = JSON.parse(run.stdout.trim().split('\n').pop()); } catch { /* reported below */ }
  fs.rmSync(home, { recursive: true, force: true });
  const problems = [];
  if (!String(out.blocked).includes('UPDATE_REQUIRED') || !String(out.blocked).includes('Update with')) problems.push(`below the minimum: ${out.blocked}`);
  if (String(out.allowed).includes('UPDATE_REQUIRED')) problems.push(`at the minimum: ${out.allowed}`);
  if (out.solution !== null || out.object !== null) problems.push('a server sends instructions');
  record('an out-of-date copy refuses tool calls', run.status === 0 && problems.length === 0, problems.join('\n        ') || run.stderr.slice(0, 400));
}

// One folder works in one tenant workspace. Three things decide that, and each
// is checked here: what a create carries so the new item lands in the folder's
// workspace, which write or link is refused because the item it names lives in
// another workspace, and the repair that puts back a workspace a tenant route
// dropped (a write with no `x-ua-project-id` header moves the item to Global,
// and a header of `0` matches nothing — both measured on a tenant).
{
  const name = 'a solution works in one workspace: creates carry it, outside writes and links are refused';
  const problems = [];
  const same = (actual, expected, what) => {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) problems.push(`${what}: got ${JSON.stringify(actual)}`);
  };
  try {
    const contracts = await import(new URL('./lib/contracts.mjs', import.meta.url));
    const gate = await import(new URL('./lib/workspace-gate.mjs', import.meta.url));
    const links = await import(new URL('./lib/entity-links.mjs', import.meta.url));
    const workspaces = await import(new URL('./platform/workspaces.mjs', import.meta.url));
    const { createService } = await import(new URL('./platform/service.mjs', import.meta.url));
    const host = 'example.uat.unifyapps.com';

    // The header: a workspace sends its id, Global sends nothing. Never "0".
    same(contracts.workspaceHeaderValue('194'), '194', 'a workspace id is sent as text');
    same(contracts.workspaceHeaderValue(0), undefined, 'a workspace of 0 is sent as nothing');
    same(contracts.workspaceHeaderValue('abc'), undefined, 'a workspace that is not a number is sent as nothing');
    same(contracts.workspaceHeaders('194'), { [contracts.WORKSPACE_HEADER]: '194' }, 'the header a workspace carries');
    same(contracts.workspaceHeaders(contracts.GLOBAL_WORKSPACE_ID), {}, 'Global carries no header');

    // A create takes the folder's workspace, under the argument its own tool takes.
    same(gate.withWorkspace('create_app', { name: 'Orders' }, '194'), { name: 'Orders', projectId: 194 }, 'create_app takes the workspace');
    same(gate.withWorkspace('apply_object_batch', { steps: [] }, '194'), { steps: [], project: '194' }, 'the object batch takes the workspace as text');
    same(gate.withWorkspace('save_knowledge_sets', { knowledgeSets: [{ name: 'Docs' }, { knowledgeSetId: 'k1', name: 'Old' }] }, '194'),
      { knowledgeSets: [{ name: 'Docs', projectId: '194' }, { knowledgeSetId: 'k1', name: 'Old' }] }, 'only a new knowledge set takes the workspace');
    // Deliberately left out: the tool refuses a workspace on a variable that
    // exists, and one save carries new and existing variables together.
    same(gate.withWorkspace('save_env_variables', { variables: [{ name: 'KEY' }] }, '194'), { variables: [{ name: 'KEY' }] }, 'env variables are left alone');
    same(gate.withWorkspace('create_app', { name: 'Orders', projectId: 7 }, '194'), { name: 'Orders', projectId: 7 }, 'a workspace the caller named is kept');
    same(gate.withWorkspace('create_app', { name: 'Orders' }, '0'), { name: 'Orders' }, 'Global adds nothing');
    same(gate.withWorkspace('create_agent', { name: 'Helper' }, '194'), { name: 'Helper' }, 'a tool with no workspace argument is untouched');

    // A write names the item whose workspace decides it, and where to read it.
    same(gate.writeTarget('apply_page_edits', { interfaceId: 'app-1', edits: [] }),
      { kind: 'app', id: 'app-1', path: '/api/entity/e_interface/app-1' }, 'a page edit names its app');
    same(gate.writeTarget('deploy_workflow', { workflowId: 'wf1' }),
      { kind: 'automation', id: 'wf1', path: '/api/workflow-definition/wf1' }, 'a deploy names its automation');
    same(gate.writeTarget('create_app', { name: 'Orders' }), null, 'a create names no existing item');
    same(gate.writeTarget('apply_page_edits', {}), null, 'a write with no id names nothing');
    same(gate.workspaceReadPath('ai-agent', 'a1'), null, 'no read answers an AI agent\'s workspace yet');
    if (!gate.UNCHECKED_KINDS.includes('ai agent')) problems.push('the ungated kinds no longer name the AI agent');
    // An object batch is checked for every object it edits, never only the first.
    same(gate.writeTargets('apply_object_batch', { steps: [
      { tool: 'create_object', args: { name: 'New' } },
      { tool: 'apply_object_edits', args: { objectId: 'obj_a' } },
      { tool: 'update_object_settings', args: { objectId: 'obj_b' } },
      { tool: 'apply_object_edits', args: { objectId: 'obj_a' } },
    ] }).map((target) => target.id), ['obj_a', 'obj_b'], 'every object a batch edits is checked');

    // The rule itself, from both sides.
    for (const [solution, item, expected] of [['194', '194', true], ['194', '199', false], ['194', '0', false], ['194', undefined, false],
      [null, undefined, true], [null, '199', true], ['0', '199', true]]) {
      if (gate.workspaceAllows(solution, item) !== expected) problems.push(`a solution in ${solution} on an item in ${item} should be ${expected}`);
    }

    // A create that cannot name a workspace is refused up front.
    for (const tool of ['create_connection', 'save_connector', 'save_policy']) {
      if (!gate.landsOutsideWorkspace(tool)) problems.push(`${tool} should be refused in a workspace solution`);
    }
    // llm-tools places these from the session's x-ua-project-id, which the bridge sends.
    for (const tool of ['create_app', 'create_pages', 'save_api', 'create_agent', 'create_dataset', 'create_metrics',
      'create_experiments', 'create_context_graph', 'create_test_suite', 'create_test_plan']) {
      if (gate.landsOutsideWorkspace(tool)) problems.push(`${tool} places its item, so it must not be refused`);
    }

    // Every tool call of a folder in a workspace carries that workspace; Global carries none.
    const bridge = await import(new URL('./mcp-bridge.mjs', import.meta.url));
    same(bridge.clientHeaders({ sessionId: 's1', solutionId: 'e_1', version: '1.0.0', workspaceId: '194' })[contracts.WORKSPACE_HEADER], '194',
      'a call from a workspace folder names the workspace');
    for (const workspaceId of ['0', 0, null, undefined, 'abc']) {
      if (contracts.WORKSPACE_HEADER in bridge.clientHeaders({ sessionId: 's1', version: '1.0.0', workspaceId })) {
        problems.push(`a call with workspace ${JSON.stringify(workspaceId)} must carry no workspace header`);
      }
    }

    // A new automation is seen in llm-tools' current answer ({ success, response }) and in the older flat one.
    const { createdEntityRefs } = await import(new URL('./lib/mcp-entity-changes.mjs', import.meta.url));
    const savedReply = (payload) => [{ jsonrpc: '2.0', id: 7, result: { structuredContent: payload, content: [] } }];
    const refsOf = (payload, args = {}) => createdEntityRefs({ server: '/mcp/automation-code', tool: 'compile_and_save_workflow', args, replies: savedReply(payload), requestId: 7 });
    same(refsOf({ success: true, response: { workflowId: 'wf_new', version: 1, created: true } }), [{ kind: 'automation', id: 'wf_new' }],
      'a created automation in the { success, response } answer');
    same(refsOf({ ok: true, workflowId: 'wf_new', version: 1, created: true }), [{ kind: 'automation', id: 'wf_new' }], 'a created automation in the flat answer');
    same(refsOf({ success: true, response: { workflowId: 'wf_old', version: 4, created: false } }, { workflowId: 'wf_old' }), [], 'an update creates nothing');

    // A permission refusal is still one when llm-tools says more after the fixed sentence.
    const denied = "You don't have permission to perform this action.";
    const deniedReply = (text) => ({ result: { isError: true, content: [{ type: 'text', text }] } });
    for (const [text, expected] of [[denied, true], [`${denied} compile_and_save_workflow needs NEBULA_MCP_TOOLS CREATE and EDIT in workspace 194.`, true],
      [JSON.stringify({ ok: false, error: `${denied} Needs CREATE.` }), true], [JSON.stringify({ success: false, error: { error: denied } }), true],
      ['The automation failed to compile.', false]]) {
      if (bridge.isPermissionRefusal(deniedReply(text)) !== expected) problems.push(`isPermissionRefusal should be ${expected} for: ${text.slice(0, 80)}`);
    }
    // A read must never be gated as a write: it would refuse looking at another
    // workspace, which is always allowed.
    const reads = new Set(Object.values(contracts.TENANT_ONLY_READ_TOOLS).flatMap((set) => [...set]));
    const gated = [...Object.keys(gate.WORKSPACE_CREATE_ARGS), ...Object.keys(gate.WORKSPACE_CREATE_ITEMS),
      ...Object.keys(gate.WORKSPACE_WRITE_TARGETS), ...gate.WORKSPACE_UNPLACEABLE_CREATES];
    for (const tool of gated) {
      if (reads.has(tool)) problems.push(`${tool} is a read, so the workspace gate must not name it`);
      if (!/^[a-z][a-z0-9_]*$/u.test(tool)) problems.push(`${tool} is not a tool name`);
    }

    // The refusal names the item, both workspaces and the one way out.
    const refusal = contracts.errorMessage('WORKSPACE_MISMATCH', { asset: 'The app `app-1`', assetWorkspace: 'Delivery', solutionWorkspace: 'Global' });
    for (const word of ['app-1', 'Delivery', 'Global', 'Open a solution in Delivery']) {
      if (!refusal.includes(word)) problems.push(`the refusal does not name ${word}`);
    }

    // A link opens in the solution's workspace; Global keeps `/p/0`.
    same(links.entityUrl(host, { kind: 'app', id: 'app-1' }, { workspaceId: '194' }), `https://${host}/p/194/interfaces/app-1/builder`, 'a link carries the workspace');
    same(links.entityUrl(host, { kind: 'app', id: 'app-1' }), `https://${host}/p/0/interfaces/app-1/builder`, 'a link with no workspace is Global');
    same(links.previewUrl(host, { kind: 'app', id: 'app-1' }, { workspaceId: '194' }), `https://${host}/p/194/interfaces/app-1/preview`, 'a preview carries the workspace');
    same(links.entityUrl(host, { kind: 'changeset', id: 'c1' }, { workspaceId: '194' }), `https://${host}/settings/change-sets/outbound/c1/details`, 'the changeset screens sit outside every workspace');

    // A solution with no workspace reads as Global, not as unknown.
    same(workspaces.workspaceOf({}), { id: '0', name: 'Global', global: true }, 'no workspace reads as Global');
    same(workspaces.workspaceOf({ workspaceId: '194', workspaceName: 'Delivery' }), { id: '194', name: 'Delivery', global: false }, 'a workspace reads by name');
    same(workspaces.workspaceOf({ workspaceId: '194' }), { id: '194', name: 'Workspace 194', global: false }, 'a workspace with no name reads by id');

    // The repair: `save_solution_record` sends no workspace header, so the write
    // lands and the record falls out of its workspace. The service reads the
    // answer back and puts it right through the entity API, which does send it.
    const record = { id: 'e_1', entityType: 'e_solution', version: 1, properties: { name: 'Portal', memory: '' }, projectId: 194 };
    const calls = [];
    const api = async (pathname, body, method, options = {}) => {
      calls.push({ pathname, workspaceId: options.workspaceId });
      if (pathname === '/api/entity/update') { record.version += 1; record.projectId = Number(options.workspaceId ?? 0) || undefined; }
      return { status: 200, body: { ...record } };
    };
    const callTool = async ({ name: tool }) => {
      if (tool !== 'save_solution_record') throw new Error(`unexpected tool ${tool}`);
      record.projectId = undefined;
      record.version += 1;
      return { record: { ...record } };
    };
    const saved = await createService({ host, api, callTool, workspaceId: '194' }).update(record, { memory: 'a line' });
    if (String(saved.projectId) !== '194') problems.push(`the solution did not go back to its workspace: ${JSON.stringify(saved.projectId)}`);
    if (!calls.some((call) => call.pathname === '/api/entity/update' && call.workspaceId === '194')) {
      problems.push('the repair did not write through the entity API with the workspace header');
    }

    // A link to an entity in another workspace is refused; one this folder may
    // change, one no read can place, and a folder in no workspace all pass.
    const reads2 = [];
    const workspaceOfPath = { '/api/entity/e_interface/app-elsewhere': 199, '/api/entity-type?entityType=obj_here': 194 };
    const fakeFetch = async (tenant, pathname) => {
      reads2.push(pathname);
      const projectId = workspaceOfPath[pathname];
      return { ok: true, status: 200, json: async () => (projectId ? { projectId } : {}) };
    };
    const { assertLinkable } = await import(new URL('./folder/entity-cache.mjs', import.meta.url));
    workspaces.__setTenantFetchForTest(fakeFetch);
    try {
      const here = { state: { tenant: host, workspaceId: '194', workspaceName: 'Delivery' } };
      await assertLinkable(here, [{ kind: 'object', id: 'obj_here' }]);
      await assertLinkable(here, [{ kind: 'ai-agent', id: 'agent-1' }]);
      await assertLinkable({ state: { tenant: host } }, [{ kind: 'app', id: 'app-elsewhere' }]);
      let refused = null;
      try { await assertLinkable(here, [{ kind: 'app', id: 'app-elsewhere' }]); }
      catch (error) { refused = error; }
      if (refused?.code !== 'WORKSPACE_MISMATCH') problems.push(`a link into another workspace was not refused: ${refused?.code ?? 'it passed'}`);
      else if (!refused.message.includes('app-elsewhere')) problems.push('the link refusal does not name the app');
    } finally { workspaces.__setTenantFetchForTest(null); }
    // No kind outside apps, objects and automations is read at all.
    if (reads2.some((pathname) => pathname.includes('agent-1'))) problems.push('an AI agent was read for a workspace it cannot answer');
  } catch (error) {
    problems.push(`${error.message}`);
  }
  record(name, problems.length === 0, problems.slice(0, 12).join('\n        '));
}

// `workspace list` runs before any solution exists, which is when setup asks it.
{
  const name = 'workspace list runs before a solution exists, and workspace show names the folder\'s workspace';
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ua-workspace-'));
  const env = { ...process.env, UA_HOME: home, UA_FAKE: '1', CLAUDE_CODE_SESSION_ID: '00000000-0000-4000-8000-000000000001' };
  const run = (args) => spawnSync(process.execPath, [path.join(root, 'scripts/ua.mjs'), ...args, '--json'],
    { cwd: home, encoding: 'utf8', env, timeout: 60_000 });
  const problems = [];
  const listed = run(['workspace', 'list']);
  // With no tenant to work from it asks for one, which is proof it passed the
  // session gates that answer NOT_STARTED for a command needing a solution.
  if (!/Name the tenant with --tenant/u.test(`${listed.stdout}${listed.stderr}`)) {
    problems.push(`workspace list did not reach the command: ${(listed.stdout || listed.stderr || '').slice(0, 200)}`);
  }
  // `workspace show` reads the open solution, so with none it is turned away by
  // the session gate itself, the way every other solution command is.
  const shown = run(['workspace', 'show']);
  if (!/NOT_STARTED|NO_SOLUTION/u.test(`${shown.stdout}${shown.stderr}`)) {
    problems.push(`workspace show with no solution: ${(shown.stdout || shown.stderr || '').slice(0, 200)}`);
  }
  fs.rmSync(home, { recursive: true, force: true });
  record(name, problems.length === 0, problems.join('\n        '));
}

// The launcher runs `node "$@"`, so its allow rule must name a plugin script,
// and `apply` must take out the broad rule older releases wrote. Which commands
// Claude Code lets these rules through was checked with `claude -p`
// (lib/permission-rules.mjs); this keeps the rules themselves from drifting.
{
  const name = 'the run-node.sh allow rule names a plugin script, and apply retires the broad one';
  const problems = [];
  try {
    const rules = await import(pathToFileURL(path.join(root, 'scripts/lib/permission-rules.mjs')).href);
    const dir = '/c/plugins/cache/unifyapps-headless/ua';
    const launcher = rules.allowRules(dir).filter((rule) => rule.includes('run-node.sh'));
    if (!launcher.length) problems.push('no run-node.sh rule');
    for (const rule of launcher) if (!rule.includes(`${dir}/*.mjs`)) problems.push(`accepts any arguments: ${rule}`);
    const broad = [`Bash(bash "${dir}/*/scripts/run-node.sh" *)`, `Bash(bash ${dir}/0.0.9/scripts/run-node.sh:*)`];
    const mine = 'Bash(git status *)';
    const before = { permissions: { allow: [mine, ...broad] } };
    if (rules.missingRules(before, { versionsDir: dir, version: '0.0.9' }).retired.length !== 2) problems.push('check does not flag the broad rules');
    const { settings, removed } = rules.mergeRules(before, { allow: rules.allowRules(dir), ask: [], retire: rules.retiredRules(before, dir) });
    if (removed.length !== 2 || settings.permissions.allow.some((rule) => broad.includes(rule))) problems.push('apply left a broad rule in');
    if (settings.permissions.allow[0] !== mine) problems.push('apply moved or removed the person\'s own rule');
    const after = rules.missingRules(settings, { versionsDir: dir, version: '0.0.9' });
    if (after.allow.length || after.retired.length) problems.push(`not clean after apply: ${JSON.stringify(after)}`);
  } catch (error) { problems.push(error.message); }
  record(name, problems.length === 0, problems.join('\n        '));
}

// A builder's Read and Grep stay out of the person's saved sign-in, whatever
// path spells it. Run in its own process: the guard reads UA_HOME on load.
{
  const name = 'a builder cannot read or search the saved sign-in';
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ua-guard-'));
  const work = path.join(home, 'work');
  for (const dir of ['session/cookies', 'session/chrome-profile', 'loops', 'work']) fs.mkdirSync(path.join(home, dir), { recursive: true });
  fs.symlinkSync(path.join(home, 'session/cookies'), path.join(work, 'link'));
  const cases = [
    [true, 'Read', { file_path: path.join(home, 'session/cookies/t.example.com') }],
    [true, 'Read', { file_path: path.join(home, 'session/chrome-profile/Default/Cookies') }],
    [true, 'Read', { file_path: path.join(work, 'link/t.example.com') }],
    [true, 'Read', { file_path: '../session/cookies/t.example.com' }],
    [true, 'Read', { file_path: path.join(os.homedir(), '.ssh/id_ed25519') }],
    [true, 'Grep', { pattern: '_at', path: home }],
    [true, 'Grep', { pattern: '_at', path: path.join(work, 'link') }],
    [false, 'Read', { file_path: path.join(work, 'notes.md') }],
    [false, 'Read', { file_path: path.join(home, 'loops/run.json') }],
    [false, 'Grep', { pattern: 'cookies', path: work }],
  ];
  const script = `const { denyReason } = await import(${JSON.stringify(pathToFileURL(path.join(root, 'scripts/tool-guard.mjs')).href)});
    const cases = ${JSON.stringify(cases)};
    const wrong = cases.filter(([deny, tool, input]) => Boolean(denyReason({ agent_type: 'ua:fde-agent', tool_name: tool, cwd: ${JSON.stringify(work)}, tool_input: input })) !== deny);
    if (denyReason({ tool_name: 'Read', cwd: ${JSON.stringify(work)}, tool_input: cases[0][2] })) wrong.push('the main session was refused');
    console.log(JSON.stringify(wrong));`;
  const run = spawnSync(process.execPath, ['--input-type=module', '-e', script], { encoding: 'utf8', env: { ...process.env, UA_HOME: home }, timeout: 30_000 });
  let wrong;
  try { wrong = JSON.parse(run.stdout); } catch { wrong = [run.stderr.split('\n').slice(0, 3).join(' ')]; }
  fs.rmSync(home, { recursive: true, force: true });
  record(name, wrong.length === 0, wrong.map((item) => JSON.stringify(item)).join('\n        '));
}

// A builder's writes stay away from every file that steers Claude or runs code
// later: the guide, Claude's settings, the UnifyApps app's folder, a code app's
// agent rules, and a Makefile.
{
  const name = 'a builder cannot write the files that steer Claude later';
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'ua-guard-write-'));
  const cases = [
    ...['AGENTS.md', 'docs/AGENTS.md', 'CLAUDE.md', '.claude/settings.json', '.unifyapps/settings.json', 'entities/app/.agents/rules/style.md',
      '.gemini/settings.json', '.cursor/rules/x.mdc', '.cursorrules',
      '.github/workflows/ci.yml', 'Makefile', 'app/makefile', 'GNUmakefile']
      .map((file) => [true, path.join(work, file)]),
    [false, path.join(work, 'notes.md')],
  ];
  const script = `const { denyReason } = await import(${JSON.stringify(pathToFileURL(path.join(root, 'scripts/tool-guard.mjs')).href)});
    const cases = ${JSON.stringify(cases)};
    console.log(JSON.stringify(cases.filter(([deny, file]) => Boolean(denyReason({ agent_type: 'ua:fde-agent', tool_name: 'Write', cwd: ${JSON.stringify(work)}, tool_input: { file_path: file, content: 'x' } })) !== deny)));`;
  const run = spawnSync(process.execPath, ['--input-type=module', '-e', script], { encoding: 'utf8', timeout: 30_000 });
  let wrong;
  try { wrong = JSON.parse(run.stdout); } catch { wrong = [run.stderr.split('\n').slice(0, 3).join(' ')]; }
  fs.rmSync(work, { recursive: true, force: true });
  record(name, wrong.length === 0, wrong.map((item) => JSON.stringify(item)).join('\n        '));
}

// The installer adds Claude Code's permission rules only after the person's
// yes to a question that names them, never a first time when nobody can be
// asked, and keeps rules the person added before up to date with no question.
try {
  const { shouldAddRules, rulesQuestion } = await import(new URL('./install/targets/claude.mjs', import.meta.url));
  const { confirmer } = await import(new URL('./install/index.mjs', import.meta.url));
  const { MCP_SERVERS } = await import(new URL('./lib/permission-rules.mjs', import.meta.url));
  const { Readable, Writable } = await import('node:stream');
  const problems = [];
  const none = { ok: false, missing: { allow: MCP_SERVERS.map((server) => `mcp__plugin_ua_${server}`), ask: [] } };
  const some = { ok: false, missing: { allow: [`mcp__plugin_ua_${MCP_SERVERS[0]}`], ask: [] } };
  let asked = [];
  const answer = (value) => async (question) => { asked.push(question); return value; };
  const cases = [
    ['all rules there', { ok: true }, answer(true), false, 0],
    ['first time, yes', none, answer(true), true, 1],
    ['first time, no', none, answer(false), false, 1],
    ['first time, nobody to ask', none, answer(null), false, 1],
    ['settings unreadable, nobody to ask', null, answer(null), false, 1],
    ['one server not allowed yet, no', some, answer(false), false, 1],
    ['one server not allowed yet, yes', some, answer(true), true, 1],
    ['every server allowed, a script or ask rule missing', { ok: false, missing: { allow: ['Bash(node x *)'], ask: ['mcp__plugin_ua_object__delete_object'] } }, answer(null), true, 0],
  ];
  for (const [label, rules, confirm, expected, questions] of cases) {
    asked = [];
    const got = await shouldAddRules(rules, confirm);
    if (got !== expected) problems.push(`${label}: expected ${expected}, got ${got}`);
    if (asked.length !== questions) problems.push(`${label}: asked ${asked.length} times, expected ${questions}`);
  }
  const question = rulesQuestion([...MCP_SERVERS]);
  if (!MCP_SERVERS.every((server) => question.includes(server)) || !/Deletes, public uploads, connection changes/u.test(question)) problems.push('the question does not name every server and what still asks');
  const terminal = (typed) => () => ({ input: Readable.from([typed]), output: new Writable({ write(chunk, encoding, done) { done(); } }), close() {} });
  const confirmCases = [
    ['--yes', { yes: true }, () => null, true],
    ['--update', { update: true }, terminal('y\n'), null],
    ['no terminal', {}, () => null, null],
    ['typed n', {}, terminal('n\n'), false],
    ['typed Enter', {}, terminal('\n'), false],
    ['typed y', {}, terminal('y\n'), true],
    ['input ended at the question', {}, terminal(''), null],
    ['input ended after an unclear answer', {}, terminal('maybe\n'), null],
  ];
  for (const [label, options, open, expected] of confirmCases) {
    const got = await confirmer(options, open)('Add them?');
    if (got !== expected) problems.push(`confirm ${label}: expected ${expected}, got ${got}`);
  }
  // The real terminal open, in a process with no terminal at all: nobody to ask, never a crash.
  const noTerminal = spawnSync(process.execPath, ['--input-type=module', '-e',
    `const { confirmer } = await import(${JSON.stringify(pathToFileURL(path.join(root, 'scripts/install/index.mjs')).href)}); console.log(JSON.stringify(await confirmer({})('Add them?')));`],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], detached: true, timeout: 30_000 });
  if (noTerminal.status !== 0 || noTerminal.stdout.trim() !== 'null') problems.push(`with no terminal: exit ${noTerminal.status}, ${(noTerminal.stdout + noTerminal.stderr).trim().split('\n').slice(0, 2).join(' ')}`);
  record('the installer adds the Claude Code rules only after a yes', problems.length === 0, problems.join('\n        '));
} catch (error) {
  record('the installer adds the Claude Code rules only after a yes', false, error.message);
}

const failed = results.filter((result) => !result.ok);
process.stdout.write(`\n${results.length - failed.length}/${results.length} checks passed\n`);
process.exit(failed.length ? 1 : 0);
