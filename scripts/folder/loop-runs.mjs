// The loop runs a session started, read from the solution folder's `.nebula/loops/runs/`. `plan finish`
// uses it so a plan a build or fix loop ran cannot close before that run's finish gate passed; `plan report`
// and `plan revise` use it to print the live count of the run that runs the plan.
// The loops CLI writes these files (skills/native-loops/loop-orchestrator/scripts/lib/runs.mjs and
// run-log.mjs); this reads them itself, because code in scripts/ does not import the skills' code.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The goals whose finish gate checks something; every other goal passes it at once.
const GATED_GOALS = ['build', 'fix'];

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}

/** The outcome of the newest `finish.check` line of a run log, or null when the gate never ran. */
export function lastFinishCheck(logText) {
  let outcome = null;
  for (const line of String(logText ?? '').split('\n')) {
    if (!line.trim()) continue;
    // A torn line is skipped, as the loops' own reader skips it.
    try {
      const event = JSON.parse(line);
      if (event?.type === 'finish.check') outcome = event.outcome ?? null;
    } catch { /* skipped */ }
  }
  return outcome;
}

/** The build and fix runs this session started whose newest finish check did not pass. */
export function loopRunsNotPassed(home, sessionId) {
  if (!sessionId) return [];
  const base = path.join(home, '.nebula', 'loops', 'runs');
  let runIds;
  try { runIds = fs.readdirSync(base, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort(); }
  catch { return []; }
  return runIds.flatMap((runId) => {
    const dir = path.join(base, runId);
    const board = readJson(path.join(dir, 'board.json'));
    if (board?.session !== sessionId || !GATED_GOALS.includes(board.goal)) return [];
    let log = '';
    try { log = fs.readFileSync(path.join(dir, 'run-log.jsonl'), 'utf8'); } catch { /* no log: the gate never ran */ }
    const outcome = lastFinishCheck(log);
    return outcome === 'passed' ? [] : [{ id: runId, dir, goal: board.goal, outcome }];
  });
}

const LOOPS_CLI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'skills', 'native-loops', 'loop-orchestrator', 'scripts', 'loops.mjs');
const BOARD_TIMEOUT_MS = 60_000;

/**
 * The live count of every unfinished loop run that runs this plan, as `loops board` prints it, so `plan report`
 * and `plan revise` carry the count with the task that moved (a live build run never ran `loops board` after its
 * first pass). Empty when no run names the plan. A count that cannot be read says so; it never reads as none.
 */
export function liveCountsOfPlan(home, planId, { run = execFileSync, cli = LOOPS_CLI, env = process.env } = {}) {
  const base = path.join(home, '.nebula', 'loops', 'runs');
  let runIds;
  try { runIds = fs.readdirSync(base, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort(); }
  catch { return []; }
  return runIds.flatMap((runId) => {
    const dir = path.join(base, runId);
    const board = readJson(path.join(dir, 'board.json'));
    if (!board || board.finished || !(board.plans ?? []).includes(planId)) return [];
    try {
      return [run(process.execPath, [cli, 'board', '--run', dir], { cwd: home, env, timeout: BOARD_TIMEOUT_MS, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trimEnd()];
    } catch (error) {
      const why = String(error.stderr ?? error.message ?? '').trim().split('\n')[0] || 'no answer';
      return [`Live count of run ${runId}: not read (${why}). Run loops board --run ${dir}.`];
    }
  });
}
