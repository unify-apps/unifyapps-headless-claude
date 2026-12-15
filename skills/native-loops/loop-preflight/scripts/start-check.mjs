#!/usr/bin/env node
// Once at a loop's kickoff, before its first builder, browser or device step: proves the run can finish
// here, so a stale plugin, a lapsed sign-in, a sleeping Mac, plan mode or unreachable
// test data stops the run with one step instead of costing a builder attempt or hours mid-run.
// The guard hook holds a loop's first builder, browser or device step until this answers ok for that loop
// (scripts/folder/loop-start-gate.mjs), so no loop's own text has to remember it.
// Reads only; never writes to the tenant. The one thing it may change is restarting this session's caffeinate.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { check as tenantCheck, STATUS as TENANT } from './health.mjs';
import { OWN_ROOT } from './lib/ua-cli.mjs';
import { installedCopy } from '../../../../scripts/release/installed-copy.mjs';
import { startCaffeinate } from '../../../../scripts/folder/caffeinate.mjs';
import { claudeProcessSession } from '../../../../scripts/folder/claude-process.mjs';
import { canonicalCwd, homeForCwd, UA_HOME, tenantForFolder } from '../../../../scripts/folder/local.mjs';
import { sessionIdPattern } from '../../../../scripts/lib/session-paths.mjs';
import { fetchUserContext } from '../../../../scripts/platform/user-context.mjs';
import { recordStartCheck } from '../../../../scripts/folder/loop-start-gate.mjs';

const HELP = `start-check — once at a loop's kickoff, prove the run can finish here.

Usage
  node start-check.mjs run --loop <name> [--run <R>] [--app <id>] [--minutes 240] [--json] [--dir <folder>]
  node start-check.mjs data --run <R> --result ok|failed --what "<the dry call>" [--detail "<what failed>"] [--json]
  node start-check.mjs cannot-prove --run <R> --check <name> --reason "<why>" [--json]

run            Checks the plugin version, the permission mode and that the Mac stays awake. A loop that works on
               the tenant also gets the sign-in and tenant check (health.mjs), and, for an automation or AI agent build or fix, the data check.
               Writes R/start-check.json when --run is given.
data           Records the one dry call the data check asks for, then prints the whole check again.
cannot-prove   Records a check this environment cannot run. R/test-steps.md must already hold the steps
               to run it elsewhere.

Options
  --loop <name>     The loop command, such as automation-build-loop.
  --run <R>         The run folder.
  --app <id>        Passed to the tenant check: also refresh this app from the tenant.
  --minutes <n>     How long the run may take. Default 240.
  --dir <folder>    The solution folder. Default: the current folder.
  --json            Print JSON.
  -h, --help        Show this help.

Prints "START ok", "START ok, with: <warning> → <step>", "START pending: …" or "START stop: <what> → <step>".
Exit codes: 0 ok, 1 stop or pending (the JSON still prints), 2 usage.`;

// Long enough for most loop runs.
export const DEFAULT_RUN_MINUTES = 240;
// These loops work on a repo or make files, so they never reach a tenant.
// The loops whose build depends on a connection or a model the person's test account must reach.
export const DATA_CHECK = Object.freeze({
  'automation-build-loop': 'automation', 'automation-fix-loop': 'automation',
  'ai-agent-build-loop': 'agent', 'ai-agent-fix-loop': 'agent',
});
const FILE = 'start-check.json';
const TEST_STEPS = 'test-steps.md';

export function loopNeeds(loop) {
  return { tenant: true, data: DATA_CHECK[loop] ?? null };
}

const row = (check, status, detail, step = null) => ({ check, status, detail, ...(step ? { step } : {}) });

/** The plugin this script ships in is the one installed, else the session runs an old copy. */
export function versionRow(copy) {
  if (!copy?.inCache || !copy.installed || copy.isInstalled) return row('version', 'ok', 'this session runs the installed copy');
  return row('version', 'stop', `this session runs an older UnifyApps Headless than the one installed (${path.basename(copy.installed.installPath ?? '')})`,
    'type /reload-plugins, then start the loop again');
}

/** Plan mode writes nothing, so a loop in it cannot build; default mode stops at every permission prompt. */
export function permissionRow(mode) {
  if (mode === 'plan') return row('permission', 'stop', 'the session is in plan mode, where nothing can be built', 'leave plan mode (shift+tab), then start the loop again');
  if (mode === 'default') return row('permission', 'warn', 'in default mode the run pauses at every permission prompt until someone answers',
    'for a run nobody watches, switch to auto mode (shift+tab)');
  return row('permission', 'ok', mode ? `${mode} mode` : 'the mode was not recorded');
}

/** caffeinate only blocks idle sleep: a closed lid on battery still sleeps the Mac and kills the run. */
export function awakeRow({ platform, caffeinate, power }) {
  if (platform !== 'darwin') return row('awake', 'ok', 'not a Mac: the plugin does not manage sleep here');
  if (power === 'battery') return row('awake', 'warn', 'the Mac is on battery, where a closed lid still puts it to sleep', 'plug the Mac in and keep the lid open');
  if (caffeinate === 'running') return row('awake', 'ok', 'kept awake for this session');
  if (caffeinate === 'restarted') return row('awake', 'ok', 'keeping the Mac awake had stopped; it runs again');
  return row('awake', 'warn', 'could not keep the Mac awake for this session', 'keep the Mac plugged in and awake until the run ends');
}

/** The tenant check's answer as one row. */
export function tenantRow(result) {
  if (result.status === TENANT.OK) return row('tenant', 'ok', 'signed in, and the tenant answers');
  return row('tenant', 'stop', result.detail, result.nextAction);
}

/** `solution context` reads only the folder, so without --app nothing has asked the tenant yet: one read of who is signed in does. */
export async function signInRow(tenant, { ask = fetchUserContext } = {}) {
  if (!tenant) return null;
  try {
    await ask(tenant);
    return row('sign-in', 'ok', `signed in to ${tenant}`);
  } catch (error) {
    if (error?.code === 'AUTH_EXPIRED') return row('sign-in', 'stop', `signed out of ${tenant}`, 'load the setup skill yourself to sign in again, then run the start check again');
    return row('sign-in', 'stop', `${tenant} did not answer: ${error?.message ?? error}`, 'wait a few minutes, then run the start check again');
  }
}

/** The data check is a call only the model can make; this row says whether it was made and passed. */
export function dataRow(kind, saved) {
  if (!kind) return null;
  if (!saved) {
    const call = kind === 'automation' ? 'one read-only call on each connection the automation uses, and one read of its test records'
      : 'one test message to the AI agent\'s draft (for a new agent, list its model connection)';
    return row('data', 'pending', `the test data was not reached yet: make ${call}`, 'then record it with start-check.mjs data');
  }
  if (saved.result === 'ok') return row('data', 'ok', saved.what);
  return row('data', 'stop', `${saved.what} failed: ${saved.detail ?? 'no detail'}`, 'fix the connection or the test account named, then run the start check again');
}

/** stop beats pending beats ok; the line names the first row that is not ok, else the first warning. */
export function summary(rows) {
  const first = (status) => rows.find((item) => item.status === status);
  const stop = first('stop'), pending = first('pending'), warn = first('warn');
  if (stop) return { status: 'stop', line: `START stop: ${stop.detail} → ${stop.step}` };
  if (pending) return { status: 'pending', line: `START pending: ${pending.detail} → ${pending.step}` };
  if (warn) return { status: 'ok', line: `START ok, with: ${warn.detail} → ${warn.step}` };
  return { status: 'ok', line: 'START ok' };
}

/** The newest permission mode the session transcript recorded, read from its tail only: transcripts grow large. */
export function permissionModeOf(transcriptPath) {
  if (!transcriptPath) return null;
  try {
    const size = fs.statSync(transcriptPath).size;
    const length = Math.min(size, 512 * 1024);
    const buffer = Buffer.alloc(length);
    const handle = fs.openSync(transcriptPath, 'r');
    try { fs.readSync(handle, buffer, 0, length, size - length); } finally { fs.closeSync(handle); }
    const modes = [...buffer.toString('utf8').matchAll(/"permissionMode":"([A-Za-z]+)"/gu)];
    return modes.length ? modes[modes.length - 1][1] : null;
  } catch { return null; }
}

// Claude Code moves a transcript to another project folder when the session changes folder (a worktree),
// so the path the SessionStart hook saved can be stale; the file keeps its session id as its name.
export function transcriptOf(sessionId, saved, { configDir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude') } = {}) {
  if (saved && fs.existsSync(saved)) return saved;
  if (!sessionId) return null;
  const projects = path.join(configDir, 'projects');
  try {
    for (const folder of fs.readdirSync(projects)) {
      const file = path.join(projects, folder, `${sessionId}.jsonl`);
      if (fs.existsSync(file)) return file;
    }
  } catch { /* no projects folder */ }
  return null;
}

function powerSource() {
  try { return /Battery Power/u.test(execFileSync('pmset', ['-g', 'batt'], { encoding: 'utf8', timeout: 2000 })) ? 'battery' : 'ac'; }
  catch { return null; }
}

// The SessionStart hook recorded which Claude Code process runs this session; caffeinate must be tied to it.
function claudeCodePid(sessionId) {
  let pid = process.ppid;
  for (let depth = 0; depth < 8 && pid > 1; depth++) {
    if (claudeProcessSession(pid, { since: 0 }) === sessionId) return pid;
    pid = parentPid(pid);
  }
  return null;
}

function parentPid(pid) {
  try { return Number(execFileSync('ps', ['-o', 'ppid=', '-p', String(pid)], { encoding: 'utf8', timeout: 1000 }).trim()); }
  catch { return 0; }
}

function keepAwake(cwd, sessionId) {
  if (!sessionIdPattern.test(sessionId ?? '')) return 'unknown';
  // The SessionStart hook keeps the Mac awake only in a solution folder; a loop on a repo
  // (the qa loops) gets its own pid folder, so it is kept awake too.
  const binding = homeForCwd(canonicalCwd(cwd), sessionId);
  const folder = binding?.sessionHome ?? path.join(UA_HOME, 'session', 'caffeinate', sessionId);
  fs.mkdirSync(folder, { recursive: true });
  const pidFile = path.join(folder, 'caffeinate.pid');
  const running = Number(fs.existsSync(pidFile) ? fs.readFileSync(pidFile, 'utf8').trim() : 0);
  if (running && isAlive(running)) return 'running';
  const parent = claudeCodePid(sessionId);
  if (!parent) return 'unknown';
  return startCaffeinate(folder, { parent }) ? 'restarted' : 'unknown';
}

const isAlive = (pid) => { try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; } };

const readSaved = (run) => { try { return JSON.parse(fs.readFileSync(path.join(run, FILE), 'utf8')); } catch { return null; } };
const save = (run, record) => { fs.mkdirSync(run, { recursive: true }); fs.writeFileSync(path.join(run, FILE), JSON.stringify(record, null, 2) + '\n'); };

export async function runChecks({ loop, run = null, app = null, minutes = DEFAULT_RUN_MINUTES, cwd = process.cwd(), now = Date.now() }) {
  const needs = loopNeeds(loop);
  const sessionId = process.env.CLAUDE_CODE_SESSION_ID ?? null;
  const onMac = process.platform === 'darwin';
  const rows = [
    versionRow(installedCopy(OWN_ROOT)),
    permissionRow(permissionModeOf(transcriptOf(sessionId, process.env.UA_TRANSCRIPT_PATH))),
    awakeRow({ platform: process.platform, caffeinate: onMac ? keepAwake(cwd, sessionId) : null, power: onMac ? powerSource() : null }),
  ];
  if (needs.tenant) {
    const tenant = tenantRow(await tenantCheck({ app, cwd }));
    rows.push(tenant);
    // With --app the tenant check already read the tenant, which proves the sign-in.
    const signIn = tenant.status === 'ok' && !app ? await signInRow(tenantForFolder(canonicalCwd(cwd))) : null;
    if (signIn) rows.push(signIn);
  }
  const saved = run ? readSaved(run) : null;
  const data = dataRow(needs.tenant ? needs.data : null, saved?.data);
  if (data) rows.push(data);
  const record = { loop, checkedAt: new Date(now).toISOString(), minutes, rows, ...summary(rows),
    ...(saved?.data ? { data: saved.data } : {}), ...(saved?.cannotProve ? { cannotProve: saved.cannotProve } : {}) };
  if (run) save(run, record);
  tellTheGuard(record, now);
  return record;
}

// The guard hook lets the loop's first builder, browser or device step through only after this says ok.
function tellTheGuard(record, now) {
  recordStartCheck(process.env.CLAUDE_CODE_SESSION_ID, { loop: record.loop, status: record.status, line: record.line, checkedAt: new Date(now).toISOString() });
}

/** Records the dry call, then settles the whole check again from the saved rows. */
export function recordData({ run, result, what, detail = null, now = Date.now() }) {
  const saved = readSaved(run);
  if (!saved) throw new Error(`No ${FILE} in ${run}: run "start-check.mjs run" first.`);
  const kind = loopNeeds(saved.loop).data;
  if (!kind) throw new Error(`${saved.loop} has no data check.`);
  const data = { result, what, ...(detail ? { detail } : {}), at: new Date(now).toISOString() };
  const rows = saved.rows.filter((item) => item.check !== 'data').concat(dataRow(kind, data));
  const record = { ...saved, data, rows, ...summary(rows) };
  save(run, record);
  tellTheGuard(record, now);
  return record;
}

/** A check this environment cannot run: the run keeps the untested version and hands over written test steps. */
export function recordCannotProve({ run, check, reason, now = Date.now() }) {
  const steps = path.join(run, TEST_STEPS);
  if (!fs.existsSync(steps) || !fs.readFileSync(steps, 'utf8').trim()) throw new Error(`Write the steps to run "${check}" elsewhere in ${steps} first.`);
  const saved = readSaved(run) ?? { rows: [] };
  const cannotProve = (saved.cannotProve ?? []).filter((item) => item.check !== check).concat({ check, reason, steps: TEST_STEPS, at: new Date(now).toISOString() });
  const record = { ...saved, cannotProve };
  save(run, record);
  return record;
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      loop: { type: 'string' }, run: { type: 'string' }, app: { type: 'string' }, minutes: { type: 'string' }, dir: { type: 'string' },
      result: { type: 'string' }, what: { type: 'string' }, detail: { type: 'string' }, check: { type: 'string' }, reason: { type: 'string' },
      json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' },
    },
  });
  const [command] = positionals;
  if (values.help || !command) { console.log(HELP); return; }
  const usage = (message) => { console.error(`${message} Run with --help.`); process.exit(2); };
  const run = values.run ? path.resolve(values.run) : null;
  let record;
  if (command === 'run') {
    if (!values.loop) usage('--loop is required.');
    const minutes = Number(values.minutes ?? DEFAULT_RUN_MINUTES);
    if (!Number.isFinite(minutes) || minutes <= 0) usage('--minutes takes a number of minutes.');
    record = await runChecks({ loop: values.loop, run, app: values.app ?? null, minutes, cwd: values.dir ? path.resolve(values.dir) : process.cwd() });
  } else if (command === 'data') {
    if (!run || !['ok', 'failed'].includes(values.result) || !values.what) usage('data needs --run, --result ok|failed and --what.');
    record = recordData({ run, result: values.result, what: values.what, detail: values.detail ?? null });
  } else if (command === 'cannot-prove') {
    if (!run || !values.check || !values.reason) usage('cannot-prove needs --run, --check and --reason.');
    record = recordCannotProve({ run, check: values.check, reason: values.reason });
    if (!values.json) { console.log(`Recorded: ${values.check} cannot be proven here (${values.reason}). The steps are in ${TEST_STEPS}.`); return; }
  } else usage(`Unknown command "${command}".`);
  console.log(values.json ? JSON.stringify(record, null, 2) : record.line);
  process.exitCode = command === 'cannot-prove' || record.status === 'ok' ? 0 : 1;
}

// Compare real paths: Node resolves the main module through symlinks (~/.claude/skills links), argv[1] does not.
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  main().catch((error) => { console.error(error.message); process.exit(1); });
}
