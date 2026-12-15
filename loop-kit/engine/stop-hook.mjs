#!/usr/bin/env node
// The Stop hook of a front door run (build-loop and the other front doors). The loop's rule "never end your turn while a step can start" is text, and live
// runs broke it: the turn ended right after approve with the build not sent, and nothing happened until the person
// asked. So when this session's run has a piece with a next step, the stop is sent back with the steps to do.
//
// While a builder works (a task of the run's plans still running, read from the solution folder's local copy of each
// plan), its report will wake the session, so only a foreground step, which the session does itself, sends the stop
// back: a live run ended its turn with an agent piece's draft and approve ready, and sat idle until a builder
// reported. A next step that is a builder's (background) waits for that report. It only reads the run folders
// under <solution>/.nebula/loops/runs and those plan copies, writes one counter file in the run it blocks, and never
// calls the tenant. Any error lets the stop through, so a session with no run never notices it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runsDir, solutionDir } from '../run/paths.mjs';
import { isEngineScope } from './lib/scope.mjs';
import { localPlanTasks, readSteps } from './steps.mjs';

// A run left this long is not the one this turn is working on.
const MAX_AGE_MS = 12 * 60 * 60 * 1000;
// A ready step can also wait on the person (an approve they kept for later, a question asked in plain chat).
// The same ready steps are sent back at most this many times, then the stop goes through.
const MAX_BLOCKS = 2;
const COUNTER_FILE = 'stop-hook.json';
// A step waiting on an agent it started (a judge, a helper) writes this file; the agent's report wakes the session, so
// the turn may end. A live run with no way to end its turn polled for a file no one writes and lost ten minutes.
const WAITING_FILE = 'waiting.json';
const MAX_WAIT_MS = 45 * 60 * 1000;
const STEPS = fileURLToPath(new URL('./steps.mjs', import.meta.url));

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const mtimeOf = (file) => { try { return fs.statSync(file).mtimeMs; } catch { return 0; } };

// The last time anything in the run moved: a file lands in the run folder or a piece's proofs, the scope or the board
// is written.
function lastActivityOf(runDir) {
  const pieces = fs.readdirSync(runDir).filter((name) => /^p[1-9]\d*$/u.test(name)).map((name) => path.join(name, 'proofs'));
  return Math.max(...['', 'board.json', 'scope.json', ...pieces].map((name) => mtimeOf(path.join(runDir, name))));
}

/**
 * This session's front door runs that may still have work, newest first. A run is a front door run when its
 * scope.json holds pieces. A run another session started is never this session's; a run that recorded no session
 * counts only when no run names this one.
 */
export function sessionRuns(solution, sessionId, now = Date.now()) {
  const root = runsDir(solution);
  if (!fs.existsSync(root)) return [];
  const exact = [];
  const unnamed = [];
  for (const id of fs.readdirSync(root)) {
    const dir = path.join(root, id);
    try {
      const lastActivity = lastActivityOf(dir);
      if (now - lastActivity > MAX_AGE_MS) continue;
      const board = readJson(path.join(dir, 'board.json'));
      if (board.finished) continue;
      const scopeFile = path.join(dir, 'scope.json');
      const scope = fs.existsSync(scopeFile) ? readJson(scopeFile) : null;
      if (!isEngineScope(scope)) continue;
      const frontDoor = scope.frontDoor ?? null;
      if (board.session && board.session === sessionId) exact.push({ id, dir, lastActivity, frontDoor });
      else if (!board.session) unnamed.push({ id, dir, lastActivity, frontDoor });
    } catch { /* a broken run folder is not this hook's to judge */ }
  }
  return (exact.length ? exact : unnamed).sort((left, right) => right.lastActivity - left.lastActivity);
}

// Stopped by the person, by a step that found the run cannot go on, or handed to another loop.
const isHalted = (runDir) => fs.existsSync(path.join(runDir, 'stop.json')) || fs.existsSync(path.join(runDir, 'handoff.json'));

/** Whether a task of one of the run's plans is still running, from the solution folder's local copy of each plan. */
export function builderAtWork(solution, planIds = []) {
  return planIds.some((id) => (localPlanTasks(solution, id) ?? []).some((task) => task.status === 'running'));
}

// Counts the blocks on the same next steps; true while one more is allowed.
function countBlock(runDir, readyKeys) {
  const file = path.join(runDir, COUNTER_FILE);
  let last = null;
  try { last = readJson(file); } catch { /* no block yet */ }
  const blocks = last?.ready === readyKeys ? Number(last.blocks) || 0 : 0;
  if (blocks >= MAX_BLOCKS) return false;
  fs.writeFileSync(file, `${JSON.stringify({ ready: readyKeys, blocks: blocks + 1 })}\n`);
  return true;
}

// The next step of each piece: every piece walks its steps at once, and its waits hold back only its builder tasks.
// With every piece finished, the front door's finish is next; it offers the cleanup, which runs only when asked.
// With a builder at work, only the steps the session does itself (foreground) count.
function readyOf(answer, { foregroundOnly = false } = {}) {
  if (answer.allFinished) return [{ key: 'finish' }];
  const runsOf = (piece) => piece.steps.find((step) => step.step === piece.next)?.runs;
  return answer.pieces
    .filter((piece) => piece.next && (!foregroundOnly || runsOf(piece) === 'foreground'))
    .map((piece) => ({ key: `${piece.id}.${piece.next}` }));
}

function reasonFor(run, ready) {
  const steps = ready.map((step) => step.key).join(', ');
  return `${run.frontDoor ?? 'front door'} run ${run.id}: next and not done: ${steps}. Do each now as its how-to says `
    + `(node "${STEPS}" --run "${run.dir}" --piece <piece> names it). End the turn only when a step waits on the person's answer, `
    + `or when the person asked to stop or pause: then first write ${path.join(run.dir, 'stop.json')} as `
    + `{ "why": "<piece or run>: the person asked to stop" }.`;
}

/**
 * The Stop hook's answer for one hook input: `{ decision: 'block', reason }`, or null to let the stop through.
 * `loops` reads the graphs from somewhere else (tests).
 */
export async function stopDecision(input, { loops, now = Date.now() } = {}) {
  try {
    // The agent is already going on because of a stop hook: never send it back twice in one go.
    if (!input || input.stop_hook_active) return null;
    const solution = solutionDir(null, input.cwd || process.cwd());
    const runs = sessionRuns(solution, input.session_id ?? null, now);
    if (!runs.length) return null;
    for (const run of runs) {
      try {
        if (isHalted(run.dir) || waitingOnAgent(run.dir, now)) continue;
        const atWork = builderAtWork(solution, readJson(path.join(run.dir, 'board.json')).plans ?? []);
        const answer = readSteps(run.dir, loops ? { loopsDir: loops } : {});
        if (answer.problems.length) continue;
        const ready = readyOf(answer, { foregroundOnly: atWork });
        if (!ready.length) continue;
        if (!countBlock(run.dir, ready.map((step) => step.key).join(','))) continue;
        return { decision: 'block', reason: reasonFor(run, ready) };
      } catch { /* a run steps cannot read is left alone */ }
    }
    return null;
  } catch {
    return null;
  }
}

/** Whether a step of this run waits on an agent it started: `waiting.json` with a `since` under 45 minutes old. */
function waitingOnAgent(runDir, now) {
  try {
    const since = Date.parse(readJson(path.join(runDir, WAITING_FILE)).since);
    return Number.isFinite(since) && now - since < MAX_WAIT_MS;
  } catch {
    return false;
  }
}

async function main() {
  let input = null;
  try { input = JSON.parse(fs.readFileSync(0, 'utf8')); } catch { return; }
  const answer = await stopDecision(input);
  if (answer) process.stdout.write(`${JSON.stringify(answer)}\n`);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  main().catch(() => {}).finally(() => process.exit(0));
}
