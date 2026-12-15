#!/usr/bin/env node
// steps: what a build run's pieces do next, read fresh from the run folder each time. It writes nothing.
//
//   node steps.mjs --run <dir> [--json]                 the scope's problems, then each piece: finished, or can go
//                                                       with the pieces its tasks wait for (until each is built),
//                                                       and its next step
//   node steps.mjs --run <dir> --piece p1 [--json]      the piece's chosen steps in graph order, each with its how-to
//                                                       and whether its proof is in, the steps left out and why,
//                                                       its fix-round limits, and its next step: the first chosen
//                                                       one with no proof
//   node steps.mjs --run <dir> --calls [--json]         the exact shapes the scope writes, then for each piece: its
//                                                       loop's ways in, each optional step a fact decides with its
//                                                       decision, and each one that needs a run-or-skip call, with
//                                                       what it does and its rule
//   node steps.mjs --run <dir> --release [--json]       the builder tasks that may go now, across every piece's plan:
//                                                       one `plan ready --only` command per piece, and what the rest
//                                                       wait for
//
// A step's proof is `<run>/<piece>/proofs/<step>.json`. Every command it prints is written out in full: the plugin's
// own script by its absolute path and the run folder by its absolute path. The builders' test rows and the cleanup
// offer are test-data.mjs's. --loops <dir> reads the graphs from somewhere else (tests).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parsePlan } from '../../scripts/lib/formats.mjs';
import { solutionDir } from '../run/paths.mjs';
import { releasedTasks } from './lib/release.mjs';
import { callsNeeded, checksOn, decidedSteps, scopeProblems, targetEvidenceProblems } from './lib/scope.mjs';
import { isBuilt, proofProblem, runSteps } from './lib/steps.mjs';

const PLUGIN_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const STEPS = fileURLToPath(import.meta.url);
const UA_CLI = path.join(PLUGIN_ROOT, 'scripts', 'ua.mjs');

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const readIfThere = (file) => (fs.existsSync(file) ? readJson(file) : null);

/**
 * A piece's proofs: `done`, the step ids whose proof file holds a proof of the right shape, and `problems`, one line
 * per proof file that does not (it does not count, so its step is still to do). `graph` says which steps are checks.
 */
export function readProofs(runDir, piece, graph = null) {
  const dir = path.join(runDir, piece, 'proofs');
  const done = new Set();
  const problems = [];
  if (!fs.existsSync(dir)) return { done, problems };
  for (const name of fs.readdirSync(dir).filter((file) => file.endsWith('.json'))) {
    const step = name.slice(0, -'.json'.length);
    const problem = proofProblem(graph?.nodes?.find((node) => node.id === step) ?? { id: step }, fs.readFileSync(path.join(dir, name), 'utf8'));
    if (problem) problems.push(`proof ${path.join(runDir, piece, 'proofs', name)} ${problem}: fix it, and the step counts as done`);
    else done.add(step);
  }
  return { done, problems };
}

/** The step ids of a piece whose proof counts. */
export function proofsIn(runDir, piece, graph = null) {
  return readProofs(runDir, piece, graph).done;
}

/**
 * A plan's tasks from the solution folder's local copy, `records/plans/<id>.json`, which every plan command keeps
 * current; null when there is no copy. Reading it makes no tenant call.
 */
export function localPlanTasks(solution, planId) {
  if (!/^[\w-]+$/u.test(String(planId))) return null;
  const file = path.join(solution, 'records', 'plans', `${planId}.json`);
  if (!fs.existsSync(file)) return null;
  return parsePlan(readJson(file).properties?.plan ?? '').tasks;
}

/**
 * The builder tasks that may go now, across every piece's own plan: `releasedTasks`' answer, read from each piece's
 * tasks.json, its plan id in `<piece>/plan.json`, that plan's local copy and the piece's build and deploy proofs.
 */
export function readRelease(runDir, { solution = solutionDir(null, runDir), loopsDir = path.join(PLUGIN_ROOT, 'loops') } = {}) {
  const scope = readIfThere(path.join(runDir, 'scope.json'));
  const graphs = graphsFor(scope, loopsDir);
  const pieces = {};
  for (const [id, piece] of Object.entries(scope?.pieces ?? {})) {
    const planId = readIfThere(path.join(runDir, id, 'plan.json'))?.plan ?? null;
    const planTasks = planId ? localPlanTasks(solution, planId) : null;
    pieces[id] = {
      dependsOn: piece.dependsOn ?? [],
      built: isBuilt({ graph: graphs[piece.loop], piece, checks: checksOn(scope), proofs: proofsIn(runDir, id, graphs[piece.loop]) }),
      tasks: readIfThere(path.join(runDir, id, 'tasks.json')) ?? [],
      plan: planTasks ? { id: planId, statusOf: Object.fromEntries(planTasks.map((task) => [task.id, task.status])) } : null,
    };
  }
  const answer = releasedTasks(pieces);
  // A loop whose build step says `"spread": true` sends its tasks one per builder, so tasks that wait on nothing build
  // side by side: a live run lost that when the flag lived only in the how-to and the model left it out.
  const spreads = (id) => graphs[scope.pieces[id]?.loop]?.nodes?.find((node) => node.id === 'build')?.spread === true;
  return { ...answer, release: answer.release.map((entry) => (spreads(entry.piece) ? { ...entry, spread: true } : entry)) };
}

/**
 * For each piece of the scope: its loop's ways in, the optional steps a fact decides, and the optional steps that take
 * a run-or-skip call, so the scope step picks the way and writes its calls from one list. The optional steps follow
 * the piece's way once it is one.
 */
export function readCalls(runDir, { loopsDir = path.join(PLUGIN_ROOT, 'loops') } = {}) {
  const scope = readIfThere(path.join(runDir, 'scope.json'));
  const graphs = graphsFor(scope, loopsDir);
  return Object.entries(scope?.pieces ?? {}).map(([id, piece]) => {
    const graph = graphs[piece.loop];
    if (!graph) return { piece: id, loop: piece.loop, problem: `no graph for loop ${piece.loop}` };
    const ways = graph.ways ?? {};
    const onWay = piece.way in ways;
    const calls = onWay ? callsNeeded(graph, piece, checksOn(scope)) : [];
    const decided = onWay ? decidedSteps(graph, piece, checksOn(scope)) : [];
    return { piece: id, loop: piece.loop, way: piece.way ?? null, ways, decided, calls };
  });
}

// The fields the scope writes from this list, in the exact shape it checks, so no call is written from memory.
const SHAPES = [
  'call shape: "steps": { "<step>": { "run": true|false, "why": "<reason from the brief, applying the step\'s rule>" } }',
  'wait shape: "because": { "<piece>": "<what this piece\'s tasks read or call of it>" }, on a piece that waits for an automation or AI agent piece',
  'split shape: "separate": "<why they are separate data models>", on the later of two pieces that both make new objects',
  'tools shape: "tools": ["<automation piece>", "automation:<name or id>"], on a new AI agent piece: every automation its tools call, or [] for none',
];

function callLines(pieces) {
  const lines = [...SHAPES];
  for (const piece of pieces) {
    if (piece.problem) { lines.push(`problem ${piece.piece}: ${piece.problem}`); continue; }
    lines.push(`${piece.piece}  ${piece.loop}  way ${piece.way ?? '(none)'}`);
    for (const [way, about] of Object.entries(piece.ways)) lines.push(`  way   ${way.padEnd(16)} ${about}${way === piece.way ? '  [this piece]' : ''}`);
    for (const step of piece.decided) lines.push(`  decided  ${step.step}  ${step.run ? 'run' : 'skip'}  ${step.fact}`);
    for (const needed of piece.calls) {
      const call = needed.call ? `  [${needed.call.run ? 'run' : 'skip'}: ${needed.call.why ?? ''}]` : '';
      lines.push(`  call  ${needed.step.padEnd(16)} ${needed.does}${call}`);
      if (needed.runWhen) lines.push(`        ${''.padEnd(16)} rule: ${needed.runWhen}`);
    }
    if (piece.way in piece.ways && !piece.calls.length && !piece.decided.length) lines.push('  no optional step on this way');
  }
  return lines.length > SHAPES.length ? lines : [...lines, 'no pieces yet: scope writes them under "pieces" in scope.json'];
}

function releaseLines(answer) {
  const lines = answer.problems.map((line) => `problem ${line}`);
  for (const entry of answer.release) lines.push(`send    ${entry.piece.padEnd(4)} node "${UA_CLI}" plan ready ${entry.plan} --mark --only ${entry.tasks.join(',')}${entry.spread ? ' --spread' : ''} --json`);
  for (const wait of answer.waiting) lines.push(`wait    ${`${wait.piece}.${wait.task}`.padEnd(8)} for ${wait.on.join(', ')}`);
  if (!lines.length) lines.push('nothing to send: every saved plan task has gone');
  return lines;
}

/**
 * The run's front door graph: `name`'s, when its graph in `loopsDir` (else the plugin's own) says `"frontDoor": true`;
 * with no name, the first front door graph by folder name, so a scope that names no front door is a build-loop run.
 * Its loop names the folder of the how-tos of the shared steps a piece does by the front door's word (approve).
 */
export function frontDoorGraph(loopsDir, name = null) {
  for (const dir of [loopsDir, path.join(PLUGIN_ROOT, 'loops')]) {
    if (!fs.existsSync(dir)) continue;
    // A scope names a loop, never a path.
    if (name && !/^[a-z]+(-[a-z]+)*-loop$/u.test(String(name))) return null;
    const names = name ? [String(name)] : fs.readdirSync(dir).sort();
    for (const loop of names) {
      const file = path.join(dir, loop, 'graph.json');
      if (!fs.existsSync(file)) continue;
      const graph = readJson(file);
      if (graph.frontDoor) return graph;
    }
  }
  return null;
}

/**
 * Every graph the scope's pieces name, from `<loops>/<loop>/graph.json`, and the front door's; a loop with no graph is
 * left out.
 */
export function graphsFor(scope, loopsDir) {
  const graphs = {};
  const frontDoor = frontDoorGraph(loopsDir, scope?.frontDoor ?? null);
  if (frontDoor) graphs[frontDoor.loop] = frontDoor;
  for (const piece of Object.values(scope?.pieces ?? {})) {
    const file = path.join(loopsDir, String(piece.loop), 'graph.json');
    if (!graphs[piece.loop] && fs.existsSync(file)) graphs[piece.loop] = readJson(file);
  }
  return graphs;
}

/**
 * The run as the main session reads it: `problems` (the scope's, and each existing target the run's copy of the
 * solution cache does not back), `proofProblems` (each proof file that does not count, and why), `halted` (a stop or
 * a hand-off), and `runSteps`' answer.
 */
export function readSteps(runDir, { loopsDir = path.join(PLUGIN_ROOT, 'loops'), pluginRoot = PLUGIN_ROOT } = {}) {
  const scope = readIfThere(path.join(runDir, 'scope.json'));
  const stop = readIfThere(path.join(runDir, 'stop.json'));
  const handoff = readIfThere(path.join(runDir, 'handoff.json'));
  const halted = handoff ? `handed to ${handoff.loop}: ${handoff.why ?? ''}`.trim() : stop ? `stopped: ${stop.why ?? ''}`.trim() : null;
  if (!scope?.pieces || !Object.keys(scope.pieces).length) {
    return { problems: halted ? [] : ['no pieces yet: scope writes them under "pieces" in scope.json'], proofProblems: [], halted, checks: false, approval: false, pieces: [], allFinished: false };
  }
  const graphs = graphsFor(scope, loopsDir);
  const problems = scopeProblems(scope, graphs);
  // `ua entity context solution --json` wraps its answer in `cache`, and the start step saves it as it comes.
  const saved = readIfThere(path.join(runDir, 'solution.json'));
  const solution = saved?.cache ?? saved;
  if (solution) problems.push(...targetEvidenceProblems(scope, solution));
  const proofs = Object.fromEntries(Object.entries(scope.pieces).map(([id, piece]) => [id, readProofs(runDir, id, graphs[piece.loop])]));
  const answer = runSteps({ scope, graphs, proofsOf: (piece) => proofs[piece]?.done ?? new Set() });
  const absolute = (howto) => (howto ? path.join(pluginRoot, howto) : null);
  const pieces = answer.pieces.map((piece) => ({ ...piece, steps: piece.steps.map((step) => ({ ...step, howto: absolute(step.howto) })) }));
  const proofProblems = Object.values(proofs).flatMap((piece) => piece.problems);
  return { problems: problems.map((line) => `scope: ${line}`), proofProblems, halted, ...answer, pieces };
}

// The one command that names a piece's steps, written out in full.
const pieceCommand = (runDir, piece) => `node "${STEPS}" --run "${runDir}" --piece ${piece}`;

const problemLines = (answer) => [...answer.problems, ...(answer.proofProblems ?? [])].map((line) => `problem ${line}`);

function runLines(answer) {
  const lines = problemLines(answer);
  if (answer.halted) lines.push(`halted  ${answer.halted}: finish, which offers the cleanup`);
  for (const piece of answer.pieces) {
    const head = `${piece.id.padEnd(4)} ${piece.loop.padEnd(22)} ${piece.name}`;
    if (piece.finished && !piece.next) { lines.push(`${head}  finished`); continue; }
    const waits = piece.waitsFor.length ? ` (its tasks wait until ${piece.waitsFor.join(', ')} ${piece.waitsFor.length > 1 ? 'are' : 'is'} built)` : '';
    const held = piece.heldFor?.length ? `waits until ${piece.heldFor.join(', ')} saved ${piece.heldFor.length > 1 ? 'their plans' : 'its plan'}` : null;
    const state = piece.finished ? 'finished, with steps added since' : held ?? `can go${waits}`;
    const next = piece.next ? `  next ${piece.next}` : '';
    lines.push(`${head}  ${state}${next}`);
  }
  if (answer.allFinished) lines.push('every piece finished: finish, which offers the cleanup');
  lines.push(`checks  ${answer.checks ? 'on' : 'off'}   approval ${answer.approval ? 'asked' : 'not asked'}`);
  return lines;
}

// One line per way back from a chosen step: the fix rounds it allows, then the escalation. One way back names no step.
function limitLines(limits) {
  return limits.map((way) => `limit  ${limits.length > 1 ? `${way.from}: ` : ''}${way.limit} ${way.to} round${way.limit > 1 ? 's' : ''} per ${way.per}, then escalate`);
}

function pieceLines(answer, piece, runDir) {
  const lines = problemLines(answer);
  // A held piece lists no steps: a live run did a held piece's start and draft because they were printed as `later`.
  if (piece.heldFor?.length) {
    lines.push(`held   until ${piece.heldFor.join(', ')} saved ${piece.heldFor.length > 1 ? 'their plans' : 'its plan'}: this piece has no step to do now`);
    for (const other of answer.pieces.filter((item) => piece.heldFor.includes(item.id) && item.next)) {
      lines.push(`now    ${other.id} ${other.next}: ${pieceCommand(runDir, other.id)}`);
    }
    return lines;
  }
  for (const step of piece.steps) {
    const mark = step.door ? 'door' : step.done ? 'done' : step.step === piece.next ? 'next' : 'later';
    lines.push(`${mark.padEnd(6)} ${step.step.padEnd(18)} ${step.runs.padEnd(10)} ${step.howto ?? "the front door's, done"}`);
  }
  for (const skip of piece.skipped) lines.push(`skip   ${skip.step.padEnd(18)} ${skip.why}`);
  lines.push(...limitLines(piece.limits));
  if (!piece.next) lines.push('every chosen step has its proof');
  return lines;
}

const USAGE = 'usage: steps.mjs --run <dir> [--piece <piece> | --calls | --release] [--json] [--loops <dir>]';
const SWITCHES = { '--json': 'json', '--release': 'release', '--calls': 'calls' };
const VALUES = { '--run': 'run', '--piece': 'piece', '--loops': 'loops' };

function parseArgs(argv) {
  const flags = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (SWITCHES[arg]) flags[SWITCHES[arg]] = true;
    else if (VALUES[arg]) {
      const value = argv[index + 1];
      if (value === undefined || value.startsWith('--')) throw new Error(`${arg} needs a value. ${USAGE}`);
      flags[VALUES[arg]] = value;
      index += 1;
    } else throw new Error(`unknown ${arg.startsWith('--') ? 'flag' : 'word'} ${arg}. ${USAGE}`);
  }
  if ([flags.piece, flags.calls, flags.release].filter(Boolean).length > 1) throw new Error(`--piece, --calls and --release go one at a time. ${USAGE}`);
  return flags;
}

function main(argv) {
  const flags = parseArgs(argv);
  if (!flags.run) throw new Error(`--run <dir> names the run folder. ${USAGE}`);
  const runDir = path.resolve(flags.run);
  if (flags.calls) {
    const pieces = readCalls(runDir, flags.loops ? { loopsDir: path.resolve(flags.loops) } : {});
    console.log(flags.json ? JSON.stringify(pieces) : callLines(pieces).join('\n'));
    return;
  }
  if (flags.release) {
    const answer = readRelease(runDir, flags.loops ? { loopsDir: path.resolve(flags.loops) } : {});
    console.log(flags.json ? JSON.stringify(answer) : releaseLines(answer).join('\n'));
    return;
  }
  const answer = readSteps(runDir, flags.loops ? { loopsDir: path.resolve(flags.loops) } : {});
  if (!flags.piece) {
    console.log(flags.json ? JSON.stringify(answer) : runLines(answer).join('\n'));
    return;
  }
  const piece = answer.pieces.find((item) => item.id === flags.piece);
  if (!piece) throw new Error(`${flags.piece} is not a piece of this run${answer.problems.length ? `:\n${answer.problems.join('\n')}` : ''}`);
  console.log(flags.json ? JSON.stringify({ problems: answer.problems, proofProblems: answer.proofProblems, checks: answer.checks, ...piece }) : pieceLines(answer, piece, runDir).join('\n'));
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  try { main(process.argv.slice(2)); } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
