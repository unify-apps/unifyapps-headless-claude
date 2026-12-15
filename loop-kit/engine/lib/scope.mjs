// The front door's scope of one run, checked against each piece's graph, and the order its pieces are listed in. Pure.
//
// A run's scope splits the ask into pieces, one per loop:
//   { "pieces": { "p1": { "loop": "object-build-loop", "name": "Invoice", "way": "description",
//                         "dependsOn": [], "steps": { "design": { "run": true, "why": "a new object" } } } } }
// Every required: false step the piece's way takes gets a run-or-skip call with a reason, except a step whose graph
// node has a `decide` rule: a fact of the scope decides it (the target is new, the way, checks on), and it takes no
// call, unless the fact lets it run and the node also has a `runWhen`. A piece waits only for whole pieces: its
// tasks wait until every piece it depends on is built (lib/steps.mjs isBuilt).
//
// `checks` is true only when the person asked for checks; with it off (the default) every check step of every piece
// is left out, and no step call names one. `approval` is true only when the person asked to see the plan before it
// is built; with it off (the default) the approve step saves and starts the plan without a question.
//
// `target` names the one thing a piece changes: "page:Order details" (an existing one, by name or id) or
// "new:page" (one this run makes). Two pieces never change the same existing thing: their builders would run side
// by side and one save would overwrite the other.
//
// A new AI agent names the automations its tools call in `tools`: an automation piece of this run in its dependsOn
// ("p2"), or one the solution holds ("automation:<name or id>"), or [] for none. A live run added the agent's lookup
// automation as a piece only once the agent's plan found it missing, and the run waited on it in a chain.
//
// Two shapes slowed live runs, so each needs a written reason. Two pieces that both make new objects split one data
// model and the second waited for the first: the later one says `"separate": "<why>"`. A wait on an automation or AI
// agent piece holds every task until that piece is built, deploy included: the waiting piece says
// `"because": { "p2": "<what its tasks read or call of it>" }`.
import { isRequired, waysOf } from './graph.mjs';

const PIECE_ID = /^p[1-9]\d*$/u;

/**
 * Whether a run folder's scope.json is a build front door's: its `pieces` is an object of p1, p2, ... entries. The
 * orchestrator writes a scope.json too (its impact analysis: app, pages, modules), which never has pieces.
 */
export function isEngineScope(scope) {
  const pieces = scope?.pieces;
  return Boolean(pieces) && typeof pieces === 'object' && !Array.isArray(pieces) && Object.keys(pieces).every((id) => PIECE_ID.test(id));
}
const TARGET = /^(?:new:([a-z-]+)|([a-z-]+):(.*\S.*))$/u;

/** A piece's target read as { kind, ref, isNew }, or null when it is not "<kind>:<name or id>" or "new:<kind>". */
export function targetOf(piece) {
  const match = TARGET.exec(String(piece?.target ?? '').trim());
  if (!match) return null;
  return match[1] ? { kind: match[1], ref: null, isNew: true } : { kind: match[2], ref: match[3].trim(), isNew: false };
}

// One problem line per piece target that is missing, of a kind its loop does not build, or changed by two pieces.
function targetProblems(pieces, graphs) {
  const problems = [];
  const changedBy = new Map();
  for (const [id, piece] of Object.entries(pieces)) {
    const target = targetOf(piece);
    const builds = graphs[piece.loop]?.builds;
    // The front door's own map lists its steps; it builds nothing, so it is never a piece.
    if (graphs[piece.loop]?.frontDoor) { problems.push(`${id}: ${piece.loop} is the front door; a piece names the loop that builds its kind`); continue; }
    if (!target) { problems.push(`${id}: target is "<kind>:<name or id>" for what it changes, or "new:<kind>"`); continue; }
    if (builds && !builds.includes(target.kind)) problems.push(`${id}: ${piece.loop} builds ${builds.join(', ')}, not ${target.kind}`);
    // A loop with makesNew false only changes what exists: a new one of its kind starts with its scope loop.
    if (target.isNew && graphs[piece.loop]?.makesNew === false) problems.push(`${id}: ${piece.loop} makes no new ${target.kind}; a new one starts with its scope loop`);
    if (target.isNew) continue;
    const thing = `${target.kind}:${target.ref.toLowerCase()}`;
    const other = changedBy.get(thing);
    if (other) problems.push(`${other} and ${id} both change ${target.kind} ${target.ref}: make them one piece`);
    else changedBy.set(thing, id);
  }
  return problems;
}

/** The steps of a piece that are on its way in, in graph order, onFail steps left out. */
export function stepsOnWay(graph, piece) {
  return graph.nodes.filter((node) => !node.onFail && waysOf(graph, node).includes(piece.way));
}

/** Whether the run checks its work: only when the person asked, which the scope says with `"checks": true`. */
export const checksOn = (scope) => scope?.checks === true;

/** Whether approve asks before the plan starts: only when the person asked to see it, `"approval": true`. */
export const approvalOn = (scope) => scope?.approval === true;

// Each fact a `decide` rule names, in words, as it holds and as it does not.
const FACT_WORDS = {
  new: ['the target is new', 'the target exists'],
  checks: ['checks are on', 'checks are off'],
};

function factHolds(fact, piece, checks) {
  if (fact === 'new') return targetOf(piece)?.isNew === true;
  if (fact === 'checks') return checks;
  return piece.way === fact.slice('way:'.length);
}

function factWords(fact, holds) {
  if (FACT_WORDS[fact]) return FACT_WORDS[fact][holds ? 0 : 1];
  const way = fact.slice('way:'.length);
  return holds ? `the way is ${way}` : `the way is not ${way}`;
}

/** A node's `decide` rule in words: "skip when the target is new". */
export function ruleWords(node) {
  const [mode, fact] = Object.entries(node.decide)[0];
  return `${mode} when ${factWords(fact, true)}`;
}

/**
 * How a fact decides this optional step for this piece: `{ run, fact }`, the fact in words as it stands for the
 * piece. Null when the step is required on the piece's way, has no `decide` rule, or has a `runWhen` beside it that
 * the fact lets run: the scope calls it then.
 */
export function decisionOf(node, piece, checks = false) {
  if (!node.decide || isRequired(node, piece.way)) return null;
  const [mode, fact] = Object.entries(node.decide)[0];
  const holds = factHolds(fact, piece, checks);
  const run = mode === 'run' ? holds : !holds;
  // Beside a runWhen the fact only ever skips: when it lets the step run, the step's own rule decides.
  if (run && node.runWhen !== undefined) return null;
  return { run, fact: factWords(fact, holds) };
}

/** The steps this piece runs: every required one, every optional one its fact decides to run or the front door
 * called run, check steps only when the run checks. */
export function chosenSteps(graph, piece, checks = false) {
  return stepsOnWay(graph, piece)
    .filter((node) => checks || !node.check)
    .filter((node) => {
      if (isRequired(node, piece.way)) return true;
      const decision = decisionOf(node, piece, checks);
      return decision ? decision.run : piece.steps?.[node.id]?.run === true;
    })
    .map((node) => node.id);
}

/**
 * The optional steps on the piece's way that take a run-or-skip call from the scope: not required on its way, not
 * decided by a fact as it stands for the piece, and not a check while checks are off. Each with what it does, the rule its call applies
 * (`runWhen`) and the call written so far (null when none).
 */
export function callsNeeded(graph, piece, checks = false) {
  return stepsOnWay(graph, piece)
    .filter((node) => !isRequired(node, piece.way) && !decisionOf(node, piece, checks) && (checks || !node.check))
    .map((node) => ({ step: node.id, does: node.does, runWhen: node.runWhen ?? null, call: piece.steps?.[node.id] ?? null }));
}

/** The optional steps on the piece's way that a fact decides, each with its decision and the fact as it stands. */
export function decidedSteps(graph, piece, checks = false) {
  return stepsOnWay(graph, piece).flatMap((node) => {
    const decision = decisionOf(node, piece, checks);
    return decision ? [{ step: node.id, ...decision }] : [];
  });
}

// One problem line per gap in a single piece's step calls.
function stepCallProblems(id, piece, graph, checks) {
  const problems = [];
  const onWay = new Map(stepsOnWay(graph, piece).map((node) => [node.id, node]));
  const checkSteps = new Set([...onWay.values()].filter((node) => node.check && !checks).map((node) => node.id));
  const onFail = new Set(graph.nodes.filter((node) => node.onFail).map((node) => node.id));
  for (const [step, call] of Object.entries(piece.steps ?? {})) {
    const where = `${id}.${step}`;
    if (onFail.has(step)) { problems.push(`${where}: runs only when a check fails, so it takes no call`); continue; }
    const node = onWay.get(step);
    if (!node) { problems.push(`${where}: is not a step of ${piece.loop} on the ${piece.way} way`); continue; }
    if (checkSteps.has(step)) { problems.push(`${where}: is a check, and this run checks nothing unless the person asked ("checks": true), so it takes no call`); continue; }
    if (decisionOf(node, piece, checks)) { problems.push(`${where}: is decided by "${ruleWords(node)}", so it takes no call`); continue; }
    if (typeof call?.run !== 'boolean') problems.push(`${where}: run is true or false`);
    if (String(call?.why ?? '').trim().length < 3) problems.push(`${where}: says why`);
    if (call?.run === false && isRequired(node, piece.way)) problems.push(`${where}: is required, so it cannot be skipped`);
  }
  for (const needed of callsNeeded(graph, piece, checks)) {
    if (!needed.call) problems.push(`${id}.${needed.step}: optional step with no run-or-skip call`);
  }
  return problems;
}

// The kinds of piece a wait on needs a reason, each as a problem line names it.
const WAIT_NEEDS_BECAUSE = { automation: 'an automation', 'ai-agent': 'an AI agent' };
const saysWhy = (text) => String(text ?? '').trim().length >= 3;

// One problem line per dependsOn that names nothing this run will do, or waits on an automation or AI agent piece
// with no reason. A piece waits for whole pieces only: a wait on one step of another piece ("p1.build") is what made
// pieces wait on each other in a circle.
function dependencyProblems(id, piece, pieces) {
  const problems = [];
  const dependsOn = piece.dependsOn ?? [];
  for (const other of dependsOn) {
    if (!PIECE_ID.test(String(other))) problems.push(`${id}: dependsOn names whole pieces (p1, p2), not ${other}`);
    else if (other === id) problems.push(`${id}: depends on itself`);
    else if (!pieces[other]) problems.push(`${id}: depends on unknown piece ${other}`);
    else {
      const kind = WAIT_NEEDS_BECAUSE[targetOf(pieces[other])?.kind];
      if (kind && !saysWhy(piece.because?.[other])) problems.push(`${id}: waits for ${other}, ${kind}: say what its tasks read or call of it in "because": { "${other}": "<what>" }, or take ${other} out of dependsOn`);
    }
  }
  for (const other of Object.keys(piece.because ?? {})) {
    if (!dependsOn.includes(other)) problems.push(`${id}: because names ${other}, which is not in its dependsOn`);
  }
  for (const [step, call] of Object.entries(piece.steps ?? {})) {
    if (call?.dependsOn !== undefined) problems.push(`${id}.${step}: a step waits on nothing of its own: put the piece it needs in ${id}'s dependsOn`);
  }
  return problems;
}

const TOOLS_SHAPE = '"tools": ["<automation piece>", "automation:<name or id>"], every automation its tools call, or [] for none';

// One problem line per gap in an AI agent piece's `tools`: a new agent must list them, and each names an automation
// piece in its dependsOn or an automation that exists.
function toolProblems(id, piece, pieces) {
  if (targetOf(piece)?.kind !== 'ai-agent') return [];
  if (piece.tools === undefined) return targetOf(piece).isNew ? [`${id}: a new AI agent lists the automations its tools call: ${TOOLS_SHAPE}`] : [];
  if (!Array.isArray(piece.tools)) return [`${id}: tools is a list: ${TOOLS_SHAPE}`];
  const problems = [];
  for (const tool of piece.tools) {
    const text = String(tool);
    if (/^automation:.*\S/u.test(text)) continue;
    const other = pieces[text];
    if (!PIECE_ID.test(text)) problems.push(`${id}: tool ${text} is an automation piece ("p2") or "automation:<name or id>"`);
    else if (targetOf(other)?.kind !== 'automation') problems.push(`${id}: tool ${text} is not an automation piece of this run`);
    else if (!(piece.dependsOn ?? []).includes(text)) problems.push(`${id}: tool ${text} goes in its dependsOn, with "because"`);
  }
  return problems;
}

// Each kind of target, and where the cached solution lists things of that kind.
const CACHED = {
  app: (solution) => solution.apps ?? [],
  page: (solution) => (solution.apps ?? []).flatMap((app) => (app.pages ?? []).map((page) => ({ ...page, app: app.name ?? app.id }))),
  object: (solution) => solution.objects ?? [],
  automation: (solution) => solution.automations ?? [],
  'ai-agent': (solution) => solution.agents ?? [],
};

/**
 * Every existing target the solution's cache does not back, as one line each. `solution` is what
 * `ua entity context solution` answers. A target names a thing by id, or by a name only one thing of its kind has.
 */
export function targetEvidenceProblems(scope, solution) {
  if (solution?.status !== 'hit') return ['the solution cache could not be read: refresh it, then scope again'];
  const problems = [];
  for (const [id, piece] of Object.entries(scope?.pieces ?? {})) {
    for (const tool of Array.isArray(piece.tools) ? piece.tools : []) {
      const ref = /^automation:(.*\S.*)$/u.exec(String(tool))?.[1].trim();
      if (ref && !CACHED.automation(solution).some((item) => item.id === ref || String(item.name ?? '').trim().toLowerCase() === ref.toLowerCase())) {
        problems.push(`${id}: tool ${tool} is in no piece of this run and not in this solution's cache: make it an automation piece`);
      }
    }
    const target = targetOf(piece);
    if (!target || target.isNew) continue;
    // A test run's AI agent piece reads the agent live, as the test loops always have, so it needs no cache row.
    if (scope.frontDoor === 'test-loop' && target.kind === 'ai-agent') continue;
    // Users and other things the cache does not hold are read live by their piece.
    const listed = CACHED[target.kind]?.(solution);
    if (!listed) continue;
    if (listed.some((item) => item.id === target.ref)) continue;
    const named = listed.filter((item) => String(item.name ?? '').trim().toLowerCase() === target.ref.toLowerCase());
    if (!named.length) problems.push(`${id}: no ${target.kind} ${target.ref} in this solution's cache`);
    else if (named.length > 1) problems.push(`${id}: ${named.length} ${target.kind}s are named ${target.ref}: name it by id (${named.map((item) => item.id).join(', ')})`);
  }
  return problems;
}

// One problem line per later piece that makes new objects beside an earlier one and does not say why they are
// separate data models. Pieces are compared in number order, each with the first that makes new objects.
function newObjectProblems(pieces) {
  const makingObjects = Object.keys(pieces)
    .filter((id) => { const target = targetOf(pieces[id]); return target?.isNew && target.kind === 'object'; })
    .sort((left, right) => Number(left.slice(1)) - Number(right.slice(1)));
  const [first, ...later] = makingObjects;
  return later
    .filter((id) => !saysWhy(pieces[id].separate))
    .map((id) => `${first} and ${id} both make new objects: make them one piece, unless they are separate data models (say so in \`separate: "<why>"\` on the later piece)`);
}

/** Every way the scope breaks the contract, as one line each. `graphs` maps a loop name to its graph. */
export function scopeProblems(scope, graphs) {
  const pieces = scope?.pieces ?? {};
  if (!Object.keys(pieces).length) return ['the scope has no pieces'];
  const problems = [];
  if (scope.checks !== undefined && typeof scope.checks !== 'boolean') problems.push('checks is true or false: true only when the person asked for checks');
  if (scope.approval !== undefined && typeof scope.approval !== 'boolean') problems.push('approval is true or false: true only when the person asked to see the plan before it is built');
  if (scope.frontDoor !== undefined && !graphs[scope.frontDoor]?.frontDoor) problems.push(`frontDoor names the run's front door loop, one whose graph says "frontDoor": true, not ${scope.frontDoor}`);
  const checks = checksOn(scope);
  for (const [id, piece] of Object.entries(pieces)) {
    if (!PIECE_ID.test(id)) problems.push(`${id}: a piece id is p1, p2, ...`);
    const graph = graphs[piece.loop];
    if (!graph) { problems.push(`${id}: no graph for loop ${piece.loop}`); continue; }
    if (String(piece.name ?? '').trim().length < 2) problems.push(`${id}: has a name`);
    if (!(piece.way in (graph.ways ?? {}))) { problems.push(`${id}: way is one of ${Object.keys(graph.ways ?? {}).join(', ')}`); continue; }
    problems.push(...stepCallProblems(id, piece, graph, checks));
    problems.push(...dependencyProblems(id, piece, pieces));
    problems.push(...toolProblems(id, piece, pieces));
  }
  problems.push(...targetProblems(pieces, graphs));
  problems.push(...newObjectProblems(pieces));
  if (!problems.length && !pieceOrder(scope)) problems.push('the pieces depend on each other in a circle');
  return problems;
}

/**
 * The order the pieces are listed in: each after every piece it depends on, ties by number. Every piece walks its
 * steps at once (its waits hold back only its builder tasks), so this orders the printout, nothing else. Null when
 * the pieces depend on each other in a circle.
 */
export function pieceOrder(scope) {
  const pieces = scope?.pieces ?? {};
  const byNumber = Object.keys(pieces).sort((left, right) => Number(left.slice(1)) - Number(right.slice(1)));
  const placed = [];
  while (placed.length < byNumber.length) {
    const ready = byNumber.filter((id) => !placed.includes(id) && (pieces[id].dependsOn ?? []).every((other) => placed.includes(other)));
    if (!ready.length) return null;
    placed.push(...ready);
  }
  return placed;
}
