// The finish gate of a graph run: `loops run finish` on a run whose scope.json holds pieces, or on a front door run
// handed to another loop. A run may say done only when every chosen step of every piece has its proof, every plan has
// no task left open, and every test change is undone, kept or offered to the person. With checks on, each piece's
// loop adds what its pieces owe, in its own scripts/finish-check.mjs: the gate names no kind of thing.
//
// Copied from the loop orchestrator's lib/finish.mjs (buildRunProblems, buildRunFinishProblems, finishRun). The page
// rules moved to loops/app-build-loop/scripts/finish-check.mjs and the data rules to
// loops/object-build-loop/scripts/finish-check.mjs; the twin test proves the two gates give the same answer. A run
// that is not a graph run (an orchestrator stage run) still finishes with the orchestrator's gate.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { countedJobsOf, liveCountOf, liveCountTable, logCountIfMoved, renderBoard } from './board.mjs';
import { cliFailure, ua } from './ua-cli.mjs';
import { EXIT, missing, plural, usage } from './output.mjs';
import { PLUGIN_ROOT, readJson, writeJson } from './paths.mjs';
import { appendEvent, logFile, readEvents } from './run-log.mjs';
import { graphsFor, readSteps } from '../engine/steps.mjs';
import { isEngineScope } from '../engine/lib/scope.mjs';

const STEPS = path.join(PLUGIN_ROOT, 'loop-kit', 'engine', 'steps.mjs');
const TEST_DATA = path.join(PLUGIN_ROOT, 'loop-kit', 'engine', 'test-data.mjs');
const OPEN_TASK = new Set(['pending', 'running', 'failed']);
// Only these goals build or fix; the others write nothing a check could prove.
export const GATED_GOALS = Object.freeze(['build', 'fix']);
/** Where a loop keeps what its pieces owe at the finish, relative to its folder. */
export const FINISH_CHECK = path.join('scripts', 'finish-check.mjs');
const LOOP_NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/u;

/**
 * Pure: what stops a graph run from finishing. `steps` is the `steps` command's answer for the run; `graphs` each
 * piece's loop graph; `runDir` the run folder the commands name; `plans` every plan in board.json (`{ id, tasks }`);
 * `piecePlans` each piece's plan id (its `plan.json`); `leftovers` the parsed leftovers.json, null when cleanup never
 * wrote it; `proofOf(piece, step)` a step's parsed proof; `hasFile(relative)` whether the run folder holds a file;
 * `checksOf(loop)` the loop's finishProblems, or null when it owes nothing more.
 *
 * Every run: no scope problem, every chosen step of every piece has its proof, every plan has no task left pending,
 * running or failed, and every test change is undone, kept or offered to the person. With checks asked for, each
 * piece's own loop says what else it owes.
 */
export function buildRunProblems({ steps, graphs = {}, runDir = '<run>', plans = [], piecePlans = {}, leftovers = null, proofOf = () => null, hasFile = () => false, checksOf = () => null }) {
  if (steps.problems.length) return steps.problems;
  const problems = [...(steps.proofProblems ?? [])];
  // The finish offers the cleanup (test-data --offer-cleanup) and the person decides, so an offered change does not
  // hold the run: the person sees the result first.
  if (!Array.isArray(leftovers)) problems.push(`No leftovers.json: run node "${TEST_DATA}" --run "${runDir}" --offer-cleanup first, which writes [] when nothing is left to undo.`);
  else for (const item of leftovers.filter((entry) => !entry.offered)) problems.push(`test change not undone: ${item.what ?? item.entry}. Cleanup undoes it, or the person keeps it.`);
  if (steps.halted) return problems;

  for (const piece of steps.pieces) {
    for (const step of piece.steps.filter((item) => !item.done)) {
      problems.push(`${piece.id}.${step.step} has no proof (${piece.id}/proofs/${step.step}.json): run node "${STEPS}" --run "${runDir}" --piece ${piece.id} and do it first`);
    }
  }
  for (const plan of plans) {
    const open = (plan.tasks ?? []).filter((task) => OPEN_TASK.has(task.status));
    if (open.length) problems.push(`plan ${plan.id}: ${open.map((task) => `${task.id} is ${task.status}`).join(', ')}. Finish or skip each before the run ends.`);
  }
  if (!steps.checks) return problems;

  const planById = new Map(plans.map((plan) => [plan.id, plan]));
  for (const piece of steps.pieces) {
    const check = checksOf(piece.loop);
    if (!check) continue;
    problems.push(...check({ piece, graph: graphs[piece.loop] ?? null, plan: planById.get(piecePlans[piece.id]) ?? null, runDir, proofOf, hasFile }));
  }
  return problems;
}

/** Each loop's finishProblems, from its own scripts/finish-check.mjs under `root`; a loop with none owes nothing more. */
export async function loopChecks(loops, { root = PLUGIN_ROOT } = {}) {
  const checks = new Map();
  for (const loop of new Set(loops)) {
    // A scope names a loop, never a path.
    if (!LOOP_NAME.test(String(loop ?? ''))) continue;
    const file = path.join(root, 'loops', loop, FINISH_CHECK);
    if (!fs.existsSync(file)) continue;
    const module = await import(pathToFileURL(file).href);
    if (typeof module.finishProblems === 'function') checks.set(loop, module.finishProblems);
  }
  return checks;
}

/**
 * The gate of a graph run, read from its folder; `readPlanOf(id)` reads one plan ({ id, tasks }). The graphs come from
 * `pluginRoot`/loops and each loop's finish check from `checkRoot`/loops (tests keep their graphs elsewhere).
 */
export async function buildRunFinishProblems(runDir, { pluginRoot = PLUGIN_ROOT, checkRoot = pluginRoot, plans: planIds = [], readPlanOf = () => ({ tasks: [] }) } = {}) {
  const loopsDir = path.join(pluginRoot, 'loops');
  const steps = readSteps(runDir, { loopsDir, pluginRoot });
  const graphs = graphsFor(readJson(path.join(runDir, 'scope.json')), loopsDir);
  const plans = planIds.map((id) => ({ id, ...readPlanOf(id) }));
  const piecePlans = Object.fromEntries(steps.pieces.map((piece) => [piece.id, readJson(path.join(runDir, piece.id, 'plan.json'))?.plan ?? null]));
  const proofOf = (piece, step) => readJson(path.join(runDir, piece, 'proofs', `${step}.json`));
  const checks = await loopChecks(steps.pieces.map((piece) => piece.loop), { root: checkRoot });
  return buildRunProblems({
    steps, graphs, runDir, plans, piecePlans, proofOf,
    leftovers: readJson(path.join(runDir, 'leftovers.json')),
    hasFile: (relative) => fs.existsSync(path.join(runDir, relative)),
    checksOf: (loop) => checks.get(loop) ?? null,
  });
}

function readPlan(planId, { solution, session }) {
  const result = ua(['plan', 'get', planId], { cwd: solution, session });
  if (result.status !== 0 || result.json?.error) throw cliFailure(result, `plan get ${planId}`);
  return { id: planId, tasks: result.json?.tasks ?? [] };
}

/** `loops run finish` on a graph run: refuses (exit 1) with what is missing, or marks the board finished. */
export async function finishRun({ run, solution, home, session, readPlanOf = (planId) => readPlan(planId, { solution, session }) }) {
  const boardFile = path.join(run.dir, 'board.json');
  const board = readJson(boardFile);
  if (!board) throw missing(`no board.json in ${run.dir}: the run never started (loops run start)`);
  const events = fs.existsSync(logFile(run)) ? readEvents(run) : [];
  // A front door run handed to another loop built nothing itself: that loop opens its own run and finish gate.
  const handedOff = Boolean(readJson(path.join(run.dir, 'handoff.json'))?.loop);
  const graphRun = !handedOff && isEngineScope(readJson(path.join(run.dir, 'scope.json')));
  if (!handedOff && !graphRun) {
    throw usage(`run ${run.id} is not a graph run (its scope.json holds no pieces): it finishes with the run finish of the loop that started it`);
  }
  // The closing summary's count, from what the board counts; a graph run's jobs are its plans' tasks.
  const jobs = countedJobsOf({ board, plans: [] });
  const count = liveCountOf(jobs);
  const problems = handedOff ? [] : await buildRunFinishProblems(run.dir, { plans: board.plans ?? [], readPlanOf });
  const result = { problems, notChecked: [], pages: [], fixJobs: [], issues: 0, sweep: [] };
  const ok = result.problems.length === 0;
  // The run log's last count is the one the closing summary prints.
  logCountIfMoved({ run, count, events, home });
  appendEvent(run, { type: 'finish.check', outcome: ok ? 'passed' : 'refused', problems: result.problems, notChecked: result.notChecked }, { home });
  const notChecked = result.notChecked.length ? `\nNot checked:\n${result.notChecked.map((line) => `- ${line}`).join('\n')}` : '';
  const data = { ok, problems: result.problems, notChecked: result.notChecked, pages: result.pages.length, fixJobs: result.fixJobs.length, issues: result.issues, sweep: result.sweep, count };
  const sweep = result.sweep.length ? `\n${result.sweep.join('\n')}` : '';
  const counted = `\n${liveCountTable(count)}`;
  if (!ok) {
    // A refusal after an earlier pass (a check found more, or a result went missing) unfinishes the run.
    if (board.finished) {
      writeJson(boardFile, { ...board, finished: false });
      renderBoard({ run, jobs });
    }
    return { data, exit: EXIT.FAIL,
      text: `Run ${run.id} cannot finish: ${plural(result.problems.length, 'problem')}.\n${result.problems.map((line) => `- ${line}`).join('\n')}${notChecked}${counted}` };
  }
  writeJson(boardFile, { ...board, finished: true });
  renderBoard({ run, jobs });
  const proven = `${plural(result.pages.length, 'page')} built and checked, ${plural(result.issues, 'issue')} retested`;
  return { data, text: `Run ${run.id} may finish: ${proven}.${sweep}${notChecked}${counted}` };
}
