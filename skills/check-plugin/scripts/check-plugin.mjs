#!/usr/bin/env node
// Finds what stops UnifyApps Headless from working on this computer, from Node up
// to one write on the tenant, and says who fixes it how.
//
//   node check-plugin.mjs [--tenant <host>] [--folder <solution folder>] [--try-create] [--json]
//
// It expects anything to be broken. Plugin code is imported inside the steps,
// never at the top, so a step can report that the plugin's own code cannot load;
// a step that crashes or hangs is a row like any other; and the report is saved
// after each step. Nothing on the tenant changes, except that --try-create makes
// one empty object. The sign-in store gets one made-up value, removed at once. Exits 3 when nothing failed and 4 when something did: Node's
// own 0 and 1 then mean that it stopped before it answered.
import { spawn, spawnSync } from 'node:child_process';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { programsStep, signInStoreStep, websitesStep } from './outside.mjs';
import { hideAll, reportText, saveReport } from './report.mjs';
import { systemFacts } from './system.mjs';

const ROOT = fs.realpathSync(fileURLToPath(new URL('../../..', import.meta.url)));
const plugin = (file) => import(new URL(`../../../scripts/${file}`, import.meta.url).href);
const WINDOWS = process.platform === 'win32';
const INSTALL = WINDOWS
  ? 'irm https://github.com/unify-apps/unifyapps-headless-claude/releases/latest/download/install.ps1 | iex'
  : 'curl -fsSL https://github.com/unify-apps/unifyapps-headless-claude/releases/latest/download/install.sh | bash';

const args = process.argv.slice(2);
const option = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const state = { tenant: option('--tenant') ?? null, folder: path.resolve(option('--folder') ?? process.cwd()) };

const works = (found) => ({ result: 'works', found });
const skip = (found) => ({ result: 'not checked', found });
// `who` is the one who can fix it: you, IT, tenant admin, UnifyApps.
const fails = (code, found, who, fix) => ({ result: 'fails', code, found, who, fix });

function nodeOnPath() {
  const names = WINDOWS ? ['node.exe'] : ['node'];
  return String(process.env.PATH ?? process.env.Path ?? '').split(path.delimiter).filter(Boolean)
    .flatMap((dir) => names.map((name) => path.join(dir, name))).find((file) => fs.existsSync(file)) ?? null;
}

function manifestServers() {
  const servers = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin/plugin.json'), 'utf8')).mcpServers;
  const fill = (text) => text.replaceAll('${CLAUDE_PLUGIN_ROOT}', ROOT);
  return Object.entries(servers).filter(([name]) => name !== 'playwright')
    .map(([name, server]) => ({ name, command: fill(server.command), args: server.args.map(fill) }));
}

function startServer({ name, command, args: serverArgs }) {
  return new Promise((resolve) => {
    const began = Date.now();
    let out = '', err = '', done = false;
    const finish = (answer) => { if (done) return; done = true; clearTimeout(timer); child?.kill(); resolve({ name, ms: Date.now() - began, stderr: err.trim().slice(-600), ...answer }); };
    const timer = setTimeout(() => finish({ ok: false, why: 'no answer in 20 seconds' }), 20_000);
    let child;
    try { child = spawn(command, serverArgs, { cwd: ROOT, windowsHide: true, env: { ...process.env, UA_CHECKING: '1', UA_NO_UPDATE_CHECK: '1' } }); }
    catch (error) { finish({ ok: false, why: error.code ?? error.message }); return; }
    child.on('error', (error) => finish({ ok: false, why: error.code ?? error.message }));
    child.on('exit', (code) => finish({ ok: false, why: `stopped with exit code ${code}` }));
    child.stdin.on('error', () => {});
    child.stderr.on('data', (chunk) => { err += chunk; });
    child.stdout.on('data', (chunk) => {
      out += chunk;
      for (const line of out.split('\n').slice(0, -1)) {
        try { if (JSON.parse(line).id === 1) finish({ ok: true }); } catch { /* not ours */ }
      }
    });
    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'check-plugin', version: '1' } } })}\n`);
  });
}

/** What Windows itself uses to reach the tenant: its proxy, and whether that works. */
function windowsReach(host) {
  if (!WINDOWS) return null;
  const script = "$u=$env:UA_CHECK_URL;$p='';try{$p=[string][Net.WebRequest]::GetSystemWebProxy().GetProxy($u)}catch{};"
    + "try{$r=Invoke-WebRequest $u -UseBasicParsing -TimeoutSec 15;$s=[string]$r.StatusCode}catch{$s=[string][int]$_.Exception.Response.StatusCode;if($s -eq '0'){$s='none'}};Write-Output \"$p|$s\"";
  const result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8', timeout: 30_000, windowsHide: true, env: { ...process.env, UA_CHECK_URL: `https://${host}/` } });
  const [proxy, status] = String(result.stdout ?? '').trim().split('|');
  return { proxy: proxy && !proxy.includes(host) ? proxy : null, reached: /^\d{3}$/u.test(status ?? '') };
}

async function networkStep() {
  const host = state.tenant;
  const { trustSystemCertificates, certificateError, USER_AGENT } = await plugin('platform/tenant-fetch.mjs');
  const trust = trustSystemCertificates();
  try {
    const response = await fetch(`https://${host}/api/user-context`, { redirect: 'manual', headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(20_000) });
    if (response.status === 407) return fails('PROXY_SIGN_IN', 'The company proxy asks for a sign-in (HTTP 407).', 'IT', `Let Node reach https://${host} without a proxy sign-in.`);
    if (response.status >= 500) return fails('TENANT_ERROR', `${host} answered HTTP ${response.status}.`, 'UnifyApps', 'Try again in a few minutes. If it stays, send UnifyApps this report.');
    return works(`${host} answered HTTP ${response.status}.`);
  } catch (error) {
    const said = certificateError(error, host, trust);
    if (said !== error) return fails('CERTIFICATE', `Node does not trust the certificate it got for ${host} (${error.cause.code}). Either the company network puts in its own, or the tenant has one this computer was not told about.`, trust === 'added' ? 'IT' : 'you', trust === 'added' ? "Add the company's root certificate to this computer." : 'Install Node 22.19 or later, then quit the app fully and open it again.');
    const code = error?.cause?.code ?? error?.cause?.errors?.[0]?.code ?? error?.name ?? 'unknown';
    const windows = windowsReach(host);
    const proxy = windows?.proxy ?? process.env.HTTPS_PROXY ?? process.env.https_proxy ?? null;
    if (windows?.reached || proxy) {
      const found = `Node cannot reach ${host} (${code})${windows?.reached ? ', but Windows can' : ''}.`;
      if (process.env.NODE_USE_ENV_PROXY === '1') return fails('PROXY_REFUSED', `${found} Node is set to use the proxy.`, 'IT', `Check the proxy address in HTTPS_PROXY, and that the proxy lets Node reach https://${host}.`);
      return fails('PROXY', `${found} This computer goes out through a proxy, which Node does not use by default.`, 'IT',
        `Set three user environment variables: HTTPS_PROXY to the company proxy address, NODE_USE_ENV_PROXY to 1 (Node 22.21 or later), and NO_PROXY to localhost,127.0.0.1 (without it signing in breaks). Then quit the app fully and open it again. Or allow Node to reach https://${host} directly.`);
    }
    let resolved = true;
    try { await dns.lookup(host); } catch { resolved = false; }
    return resolved
      ? fails('BLOCKED', `The name ${host} is known, but the connection failed (${code}).`, 'IT', `Allow node.exe to reach https://${host} on port 443 in the firewall and the security software.`)
      : fails('NAME_NOT_FOUND', `This computer cannot find ${host} (${code}).`, 'you', 'Check the tenant address for a typing mistake, and connect to the company VPN if the tenant needs it.');
  }
}

const UNLOCK = 'Unlock the Keychain or sign-in store of this computer, then run the check again.';
const refusedCall = (error) => {
  if (error?.code === 'SIGN_IN_READ_FAILED') return fails('SIGN_IN_READ_FAILED', `${error.details?.store ?? 'The sign-in store'} could not be read: ${error.details?.reason ?? error.message}`, 'you', UNLOCK);
  if (error?.code === 'PERMISSION_REQUIRED') return fails('PERMISSION_REQUIRED', error.message, 'tenant admin', "The tenant gives one answer for two causes, so check both: (1) Platform Settings > Feature Flags: turn on the UnifyApps Headless MCP tools. (2) This person's role: add the NEBULA_MCP_TOOLS permission. Then sign out and in again.");
  if (error?.code === 'MODULE_DISABLED') return fails('MODULE_DISABLED', error.message, 'UnifyApps', 'Turn on the MCP tools module for this tenant.');
  if (error?.code === 'AUTH_EXPIRED') return fails('AUTH_EXPIRED', 'The tenant did not accept the sign-in.', 'you', 'Ask the agent to set up UnifyApps Headless again, and sign in.');
  return null;
};

// In order. `needs` names the steps that must work first; otherwise the step is not checked.
const STEPS = [
  { id: 'node', title: 'Node', run() {
    const [major] = process.versions.node.split('.').map(Number);
    const found = `Node ${process.versions.node} at ${process.execPath}`;
    if (major < 22) return fails('NODE_TOO_OLD', found, 'you', 'Install Node 22.19 or later, then quit the app fully and open it again.');
    if (manifestServers().some((server) => server.command === 'node') && !nodeOnPath()) {
      return fails('NODE_NOT_ON_PATH', `${found}, but the app starts the servers with the command "node", which this computer does not find.`, 'you',
        `Run this in a terminal, then quit the app fully and open it again: ${INSTALL}`);
    }
    return works(found);
  } },
  { id: 'files', title: 'Plugin files', async run() {
    const hookScripts = [...fs.readFileSync(path.join(ROOT, 'hooks/hooks.json'), 'utf8').matchAll(/(?:scripts|skills)\/[\w./-]+\.mjs/gu)].map(([file]) => path.join(ROOT, file));
    const missing = [...manifestServers().flatMap((server) => server.args.filter((arg) => arg.endsWith('.mjs'))), ...hookScripts].filter((file) => !fs.existsSync(file));
    if (missing.length) return fails('FILES_MISSING', `Missing: ${[...new Set(missing)].join(', ')}. Security software may have removed it.`, 'you', 'Install the plugin again. If the file goes missing again, ask IT to allow the plugin folder.');
    const { checkForUpdate } = await plugin('lib/update-check.mjs');
    const update = await checkForUpdate({});
    if (update.state === 'required') return fails('UPDATE_REQUIRED', `Version ${update.installed}; ${update.minRequired} or later is needed.`, 'you', update.command);
    const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
    return works(`Version ${version} at ${ROOT}${update.state === 'available' ? ` (${update.latest} is out: ${update.command})` : ''}`);
  } },
  { id: 'home', title: "UnifyApps Headless's folder", async run() {
    const home = path.resolve(process.env.UA_HOME || path.join(os.homedir(), '.unifyapps-solutions'));
    try {
      fs.mkdirSync(home, { recursive: true });
      const probe = path.join(home, `check-${process.pid}.tmp`);
      fs.writeFileSync(probe, 'check'); fs.unlinkSync(probe);
      fs.watch(home).close();
    } catch (error) {
      return fails('FOLDER_BLOCKED', `${home}: ${error.code ?? ''} ${error.message}`, 'IT', `Let this person read, write and watch ${home}. Or set the user environment variable UA_HOME to a folder they can, then quit the app fully and open it again.`);
    }
    try { (await plugin('folder/session-registry.mjs')).readRegistry(); }
    catch (error) { return fails('SAVED_STATE_BROKEN', error.message, 'you', `Rename ${path.join(home, 'sessions.json')}, then ask the agent to set up UnifyApps Headless again.`); }
    return works(home);
  } },
  { id: 'servers', title: 'MCP servers start', async run() {
    const servers = manifestServers(), results = [];
    for (let i = 0; i < servers.length; i += 4) results.push(...await Promise.all(servers.slice(i, i + 4).map(startServer)));
    const bad = results.filter((result) => !result.ok);
    if (!bad.length) return works(`${results.length} of ${results.length} started, the slowest in ${Math.max(...results.map((r) => r.ms))} ms.`);
    const [first] = bad;
    const found = `${bad.length} of ${results.length} did not start. ${first.name}: ${first.why}.${first.stderr ? ` It said: ${first.stderr}` : ''}`;
    if (/not allowed in NODE_OPTIONS|bad option/u.test(first.stderr)) return fails('NODE_OPTIONS', found, 'you', 'Remove the environment variable NODE_OPTIONS, or install Node 22.19 or later. Then quit the app fully and open it again.');
    if (first.why === 'ENOENT') return fails('NODE_NOT_ON_PATH', found, 'you', `Run this in a terminal, then quit the app fully and open it again: ${INSTALL}`);
    if (['EACCES', 'EPERM', 'UNKNOWN'].includes(first.why)) return fails('START_BLOCKED', found, 'IT', `Allow ${servers[0].command} to run scripts from ${ROOT} in AppLocker, Defender or the other security software.`);
    if (first.why.startsWith('no answer')) return fails('START_TOO_SLOW', found, 'IT', `Leave ${ROOT} out of the security software's live scan.`);
    return fails('START_FAILED', found, 'UnifyApps', 'Send UnifyApps this report.');
  } },
  { id: 'guard', title: 'Guard before each tool call', run() {
    const hook = JSON.parse(fs.readFileSync(path.join(ROOT, 'hooks/hooks.json'), 'utf8')).hooks.PreToolUse[0].hooks[0];
    // The app waits this long for the guard, then refuses the tool call.
    const limit = 1000 * (hook.timeout ?? 30);
    const ask = (call) => spawnSync(process.execPath, [path.join(ROOT, 'scripts/tool-guard.mjs')],
      { input: JSON.stringify({ hook_event_name: 'PreToolUse', cwd: state.folder, ...call }), encoding: 'utf8', timeout: limit + 5_000, windowsHide: true });
    const began = Date.now();
    const read = ask({ tool_name: 'Read', tool_input: { file_path: path.join(ROOT, 'README.md') } }), took = Date.now() - began;
    const said = `${read.error?.code ?? ''} ${read.stderr ?? ''} ${read.stdout ?? ''}`.trim().slice(0, 400);
    if (took >= limit) return fails('GUARD_TOO_SLOW', `It took ${(took / 1000).toFixed(1)} seconds. The app waits ${limit / 1000}, then refuses the tool call.`, 'you', 'Close other heavy work on this computer, then run the check again. If it stays, ask IT to leave the plugin folder out of the security software\'s live scan.');
    if (read.error || read.status !== 0) return fails('GUARD_FAILED', `It ended with ${read.status ?? 'no exit code'}. ${said}`, 'IT', `Allow Node to run scripts from ${ROOT}.`);
    if (/"deny"/u.test(read.stdout)) return fails('GUARD_REFUSES', `It refuses a plain read. ${said}`, 'UnifyApps', 'Send UnifyApps this report.');
    // Only asked about, never written: a builder may not write shell startup files.
    const write = ask({ agent_type: 'ua:fde-agent', tool_name: 'Write', tool_input: { file_path: path.join(os.homedir(), '.profile'), content: '' } });
    if (!/"deny"/u.test(write.stdout ?? '')) return fails('GUARD_LETS_THROUGH', 'It did not refuse a write that a builder must never make.', 'UnifyApps', 'Update UnifyApps Headless. If it stays, send UnifyApps this report.');
    return works(`Answered in ${took} ms, and refuses what it must.`);
  } },
  // Not needed by the later steps: those can pass while the app is blocked.
  { id: 'app', title: 'The app started them', async run() {
    const { readStartRecords } = await plugin('lib/start-record.mjs');
    const records = readStartRecords().filter((record) => manifestServers().some((server) => server.name === record.server)).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    if (!records.length) {
      return fails('APP_NEVER_STARTED', 'The app has not started any of the servers since this version was installed.', 'you',
        'Quit the app fully (on Windows, end it in Task Manager: closing the window leaves it running), open it again, and run this check again. If it still says this, the app itself refuses to start them, most often by company policy.');
    }
    const silent = records.filter((record) => !record.connectedAt);
    const problem = records.find((record) => record.problem);
    const last = `${records.length} servers, last ${records[0].startedAt} by ${records[0].app} with Node ${records[0].node}, version ${records[0].version}, proxy variables it was given: ${records[0].proxyVariables?.join(' ') || 'none'}.`;
    // The agent's shell may have been given a certificate that the app's servers were not, so the network step can work while they fail.
    if (/certificate/iu.test(problem?.problem.message ?? '')) {
      const [major, minor] = String(problem.node).replace(/^v/u, '').split('.').map(Number);
      const old = major < 22 || (major === 22 && minor < 19) || (major === 24 && minor < 6);
      return fails('CERTIFICATE_IN_APP', `The app started the servers with Node ${problem.node}, which does not trust the tenant's certificate, so they list no tools. A certificate given only to the agent's own commands does not reach them.`, old ? 'you' : 'IT',
        old ? "Install Node 22.19 or later, which uses the computer's own certificates. Then quit the app fully, open it again and start a new chat." : "Add the tenant's or the company's root certificate to this computer. Then quit the app fully, open it again and start a new chat.");
    }
    if (problem) return fails('SERVER_PROBLEM', `${last} ${problem.server} failed at "${problem.problem.step}": ${problem.problem.code ?? ''} ${problem.problem.message}`, 'you', 'Fix the first step that fails in this report. If nothing else fails, quit the app fully, open it again, and send UnifyApps this report if it stays.');
    if (silent.length) return fails('APP_DID_NOT_CONNECT', `${last} The app started ${silent.map((record) => record.server).join(', ')} and never said hello.`, 'UnifyApps', 'Quit the app fully and open it again. If it stays, send UnifyApps this report.');
    return works(last);
  } },
  { id: 'browser', title: 'A browser to use', async run() {
    if (process.env.UA_CHECK_NO_BROWSER === '1') return skip('Left out of this run.');
    const { BROWSER_NAMES, chromeForTestingReady, installedBrowsers } = await plugin('platform/browsers.mjs');
    const here = [...(chromeForTestingReady() ? ['chromium'] : []), ...installedBrowsers()], why = [];
    for (const name of here) {
      const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'check-browser-'));
      const browser = (...browserArgs) => spawnSync(process.execPath, [path.join(ROOT, 'skills/app-verify/scripts/browser.mjs'), folder, ...browserArgs], { encoding: 'utf8', timeout: 45_000, windowsHide: true });
      try {
        const opened = browser('open', `--browser=${name}`);
        if (opened.status === 0 && /\b42\b/u.test(browser('eval', '() => 6 * 7').stdout ?? '')) return works(`${BROWSER_NAMES[name]} opened hidden, and read a page.`);
        why.push(`${BROWSER_NAMES[name]}: ${String(opened.stderr || opened.stdout || opened.error?.code || 'no answer').trim().split('\n').at(-1).slice(0, 300)}`);
      } finally {
        browser('close');
        try { fs.rmSync(folder, { recursive: true, force: true, maxRetries: 3 }); } catch { /* the browser may hold it a moment longer */ }
      }
    }
    if (!here.length) return fails('NO_BROWSER', 'Chrome and Edge are not installed. Page checks and browser tests need one.', 'you', 'Install Google Chrome or Microsoft Edge.');
    return fails('BROWSER_BLOCKED', `No browser here can be opened by a program. ${why.join('. ')}`, 'IT', 'Allow Chrome or Edge to be opened with remote debugging (the policy RemoteDebuggingAllowed). Page checks and browser tests need it.');
  } },
  // The next three, too, are not needed by the later steps.
  { id: 'programs', title: 'Programs it uses', run: async () => programsStep({ works, fails }, (await plugin('lib/outside-needs.mjs')).PROGRAMS) },
  { id: 'websites', title: 'Websites besides the tenant', async run() {
    const { HOSTS } = await plugin('lib/outside-needs.mjs');
    // As the tenant's own calls do, or a company network that reads HTTPS blocks every address.
    (await plugin('platform/tenant-fetch.mjs')).trustSystemCertificates();
    return websitesStep({ works, fails }, HOSTS);
  } },
  { id: 'signin-store', title: 'Sign-in storage', async run() {
    const { cookieStore } = await plugin('platform/secret-store.mjs');
    const { COOKIE_DIR } = await plugin('platform/auth.mjs');
    return signInStoreStep({ works, fails }, cookieStore(COOKIE_DIR));
  } },
  { id: 'tenant', title: 'Tenant chosen', needs: ['home'], async run() {
    const { normalizeTenant } = await plugin('lib/contracts.mjs');
    if (!state.tenant) {
      const { bridgeContext } = await plugin('mcp-bridge.mjs');
      const { readRegistry } = await plugin('folder/session-registry.mjs');
      state.tenant = bridgeContext(state.folder)?.tenant ?? readRegistry().lastTenant;
    }
    if (!state.tenant) return fails('NOT_SET_UP', 'No tenant is set up on this computer.', 'you', 'Ask the agent: "set up UnifyApps Headless here". To check the network first, run this again with --tenant <your tenant address>.');
    state.tenant = normalizeTenant(state.tenant);
    return works(state.tenant);
  } },
  { id: 'network', title: 'Network to the tenant', needs: ['tenant'], run: networkStep },
  { id: 'signin', title: 'Sign-in', needs: ['network'], async run() {
    const { readCookie } = await plugin('platform/auth.mjs');
    const { verifyCookie } = await plugin('platform/user-context.mjs');
    let cookie;
    try { cookie = readCookie(state.tenant); } catch (error) { const said = refusedCall(error); if (said) return said; throw error; }
    if (!cookie) return fails('NOT_SIGNED_IN', `No sign-in for ${state.tenant} can be read on this computer.`, 'you', 'Ask the agent to set up UnifyApps Headless again, and sign in.');
    const answer = await verifyCookie(state.tenant, cookie);
    if (answer.state === 'valid') return works('The tenant accepts the saved sign-in.');
    if (answer.state === 'invalid') return fails('AUTH_EXPIRED', 'The saved sign-in has ended.', 'you', 'Ask the agent to set up UnifyApps Headless again, and sign in.');
    if (answer.status) return fails('SIGN_IN_BLOCKED', `The sign-in check was answered HTTP ${answer.status}.`, 'IT', `Something between this computer and ${state.tenant} may refuse it. Allow node.exe to reach it, and send UnifyApps this report.`);
    return fails('SIGN_IN_UNKNOWN', `The sign-in could not be checked (${answer.reason}).`, 'IT', `Allow node.exe to reach https://${state.tenant}.`);
  } },
  { id: 'tools', title: 'Tenant tools', needs: ['signin'], async run() {
    const { setupTenantMcp } = await plugin('platform/tenant-mcp.mjs');
    const { tenantMcp } = await plugin('folder/local.mjs');
    try {
      const { attempts } = await setupTenantMcp(state.tenant, { url: tenantMcp(state.tenant).url, writeConfig: () => {} });
      const empty = attempts.filter((attempt) => !attempt.toolCount);
      if (empty.length) return fails('NO_TOOLS', `No tools came from ${empty.map((attempt) => attempt.endpoint).join(', ')}.`, 'UnifyApps', 'Send UnifyApps this report.');
      return works(`${attempts.length} of ${attempts.length} servers listed ${attempts.reduce((sum, attempt) => sum + attempt.toolCount, 0)} tools.`);
    } catch (error) {
      const bad = (error.details?.attempts ?? []).filter((attempt) => !attempt.ok);
      if (!bad.length) return refusedCall(error) ?? fails('TOOLS_FAILED', error.message, 'UnifyApps', 'Send UnifyApps this report.');
      return fails('TOOLS_FAILED', bad.map((attempt) => `${attempt.endpoint}: ${attempt.cause}${attempt.status ? ` (HTTP ${attempt.status})` : ''} ${attempt.error ?? ''}`.trim()).join('; '), 'UnifyApps', 'Send UnifyApps this report.');
    }
  } },
  { id: 'read', title: 'Read from the tenant', needs: ['signin'], async run() {
    const { callTenantTool } = await plugin('platform/tenant-mcp.mjs');
    try { await callTenantTool({ host: state.tenant, route: '/mcp/object', name: 'search', args: { host: `https://${state.tenant}`, kind: 'object', query: 'a' } }); }
    catch (error) { return refusedCall(error) ?? fails('READ_FAILED', error.message, 'UnifyApps', 'Send UnifyApps this report.'); }
    return works('Listed objects.');
  } },
  { id: 'create', title: 'Create an object', needs: ['read'], async run() {
    if (!args.includes('--try-create')) return skip('Runs only with --try-create, because it makes an object.');
    const stamp = new Date().toISOString().replace(/\D/gu, '').slice(0, 14);
    const id = `OBJ_connection_check_${stamp}`;
    const { callTenantTool } = await plugin('platform/tenant-mcp.mjs');
    // Not through the chat's own server, which would link the object to the person's solution.
    const call = (name, toolArgs) => callTenantTool({ host: state.tenant, route: '/mcp/object', name, args: { host: `https://${state.tenant}`, ...toolArgs } });
    try {
      const made = await call('apply_object_batch', { steps: [{ tool: 'create_object', args: { id, name: `Connection check ${stamp}`, description: 'Made by the UnifyApps Headless check. Safe to delete.' } }] });
      if (made?.wrote === false || made?.ok === false) return fails('CREATE_REFUSED', JSON.stringify(made).slice(0, 600), 'tenant admin', "Check that this person's role may create objects.");
    } catch (error) { return refusedCall(error) ?? fails('CREATE_FAILED', error.message, 'UnifyApps', 'Send UnifyApps this report.'); }
    state.created = id;
    try {
      const read = await call('get_objects', { objectIds: [id] });
      if (read?.missing?.length) return fails('NOT_READ_BACK', `${id} was made but could not be read back.`, 'UnifyApps', 'Send UnifyApps this report.');
    } catch (error) { return refusedCall(error) ?? fails('NOT_READ_BACK', `${id} was made, but reading it back failed: ${error.message}`, 'UnifyApps', 'Send UnifyApps this report.'); }
    return works(`Made ${id} and read it back. It is still there: delete it.`);
  } },
];

// The report leaves this computer when the person sends it, so nothing in it
// names the person or opens anything.
let hide = {};
try { hide = { redactSecrets: (await plugin('lib/redact-secrets.mjs')).redactSecrets }; } catch { /* report.mjs hides by shape */ }
let version = 'unknown';
try { version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version; } catch { /* a broken copy is in the rows */ }
const system = systemFacts();
const rows = [], results = new Map();

function save(complete) {
  const count = { works: 0, fails: 0, 'not checked': 0 };
  for (const row of rows) count[row.result]++;
  // A certificate explains most of what else fails, so it is fixed first.
  const failed = rows.filter((row) => row.result === 'fails');
  const next = [...failed.filter((row) => /^CERTIFICATE/u.test(row.code)), ...failed.filter((row) => !/^CERTIFICATE/u.test(row.code))].map(({ result, ...row }, i) => ({ order: i + 1, ...row }));
  const report = hideAll({ format: 1, plugin: version, checkedAt: new Date().toISOString(), complete, count, next, rows, system }, hide);
  return { ...report, report: saveReport(report, [process.env.UA_HOME || path.join(os.homedir(), '.unifyapps-solutions'), os.tmpdir()]) };
}

/** The reads only the chat can make, so the skill never builds a tool name. */
function chatInputs() {
  const reads = JSON.parse(fs.readFileSync(new URL('../references/reads.json', import.meta.url), 'utf8'));
  const tenantReady = results.get('read') === 'works';
  const fill = (value) => (typeof value === 'string' && tenantReady ? value.replace('{host}', state.tenant).replace('{url}', `https://${state.tenant}/`) : value);
  return { tenantReady, reads: Object.entries(reads).filter(([server]) => tenantReady || server === 'playwright')
    .map(([server, { tool, args: toolArgs }]) => ({ server, tool: `mcp__plugin_ua_${server}__${tool}`, args: Object.fromEntries(Object.entries(toolArgs).map(([key, value]) => [key, fill(value)])) })) };
}

const STEP_MS = Number(process.env.UA_CHECK_STEP_MS) || 150_000;
const broken = (error) => fails('CHECK_FAILED', `${error?.code ?? error?.name}: ${error?.message ?? error}`, 'UnifyApps', 'Send UnifyApps this report.');

async function runStep(step) {
  let timer, stray;
  const stopped = new Promise((resolve) => {
    timer = setTimeout(() => resolve(fails('CHECK_HUNG', `This step gave no answer in ${STEP_MS / 1000} seconds.`, 'UnifyApps', 'Send UnifyApps this report.')), STEP_MS);
    // An error the step threw outside its own promise.
    stray = (error) => resolve(broken(error));
    process.once('uncaughtException', stray);
    process.once('unhandledRejection', stray);
  });
  try { return await Promise.race([Promise.resolve().then(() => step.run()).catch(broken), stopped]); }
  finally { clearTimeout(timer); process.off('uncaughtException', stray); process.off('unhandledRejection', stray); }
}

for (const step of STEPS) {
  const blocked = (step.needs ?? []).find((id) => results.get(id) !== 'works');
  const row = blocked ? skip(`Needs "${STEPS.find(({ id }) => id === blocked).title}" first.`) : await runStep(step);
  results.set(step.id, row.result);
  rows.push({ step: step.id, title: step.title, ...row });
  if (step !== STEPS.at(-1)) save(false);
}

const report = save(true);
let chat = null;
try { chat = chatInputs(); } catch { /* a broken copy is in the rows */ }
const out = args.includes('--json') ? `${JSON.stringify({ ...report, created: state.created ?? null, chat }, null, 2)}\n`
  : `${reportText(report)}${report.report ? `Saved in ${report.report.text}\n` : ''}`;
// A step that hung may keep Node alive.
process.stdout.write(out, () => process.exit(report.count.fails ? 4 : 3));
