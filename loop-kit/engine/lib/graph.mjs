// A loop's graph.json, checked against the contract every loop follows. Pure: it reads only the graph.
//
// A node is one step of the loop. `group` says whether the front door does its common part once (shared) or only
// this loop does it (work). `phase` says whether it runs before the front door's approve starts the plan (only read-only
// work may) or after it. `runs` says whether the main session waits for it (foreground) or starts it and moves on
// (background). `required` is the step's default: true always runs; false means the step runs on some asks only. An
// `onFail` step runs only when a way back sends the run there.
//
// Every optional step that is not a check and not an onFail step says how its run-or-skip is decided. `decide` names
// a fact the code reads from the scope, so two runs of the same ask never decide differently: `{ "run": "<fact>" }`
// runs it when the fact holds and skips it when not, `{ "skip": "<fact>" }` the other way round. The facts are FACTS
// below and `way:<way>`. Where no fact settles it, `runWhen` is the one-sentence rule the front door's scope applies,
// writing a run-or-skip call whose reason follows that rule. A step may have both: then the fact only ever skips it,
// and when the fact lets it run, the scope calls it by its rule (`{ "run": "checks" }` beside a runWhen: left out
// with checks off, called by its rule with checks on).
//
// A front door (`"frontDoor": true`) builds nothing itself. Its `pieces` steps hand the run to the pieces: one runs
// every piece's before-yes steps, one every piece's after-yes steps. A node's `howto` is `nodes/<step>.md` in the
// loop's own folder, or `front-door/<step>.md` for a step every front door shares (loop-kit/nodes/front-door/). A loop's shared step is done once the front
// door's step of the same id is, unless it names an `own` part that only this loop does (an app's browser for its
// checks, a piece's summary lines at finish).
//
// A `check` step only checks work that is already built (a test run, a page check, a review) or gets ready for those
// checks. A run leaves every check step out unless the person asked for checks (`"checks": true` in the scope), so a
// build is as quick as a direct one; asking later turns them on and the run checks what it built.
//
// Facts about the whole loop that the engine and the finish gate read instead of a loop's name:
//   `goesFirst`  true: a piece that depends on one of this loop's pieces takes no step until that piece saved its plan
//                (the objects: the other drafts copy their ids);
//   `builtBy`    the steps whose proofs make a piece's work usable by the pieces that wait on it (default
//                ["build", "deploy"]: what it built, and the deploy that puts an automation live);
//   `pageChecks` true: with checks on, each page a piece built needs its page review and browser check result;
//   `dataChecks` true: with checks on, a piece that chose `prove` is held to the data finish gate (finish-data.mjs).
//
// `next` orders the steps and proves each is reachable; `steps` walks a piece's steps in graph order, one at a time.
// `back` is a way back from a check to the loop's round step (`fix` in a build loop, `retry` in a fix loop, whose own
// `fix` step makes the fix), with the number of rounds `steps --piece` prints.
//
// A step's proof may say `{ "skipped": true, "why" }` only when the step is optional on the piece's way (the front
// door called it run, and then the person kept the agent a draft). A required step may be skipped only when its node
// names that case in `skip`; a front door step never is.

export const GROUPS = ['shared', 'work'];
export const PHASES = ['before-yes', 'after-yes'];
export const RUNS = ['foreground', 'background'];
export const KINDS = ['step', 'pieces'];
export const COUNTED_PER = ['issue', 'line', 'page', 'piece'];
// The steps every loop keeps, so it can also run them itself when the front door has not.
export const SHARED_STEPS = ['start', 'scope', 'approve', 'finish'];
// What a `decide` rule may read, besides `way:<way>`: `new`, the piece's target is "new:<kind>"; `checks`, the person
// asked for checks. Each is read from the scope alone, never from a model's judgement.
export const FACTS = ['new', 'checks'];
// The onFail step a way back goes to: a build loop's `fix`, or a fix loop's `retry` (its `fix` step makes the fix).
export const ROUND_STEPS = Object.freeze(['fix', 'retry']);
// The steps that make a piece built when its graph names no `builtBy`.
export const BUILT_BY = Object.freeze(['build', 'deploy']);
// The loop facts that are true or false.
const FLAGS = ['goesFirst', 'pageChecks', 'dataChecks'];

// A node's howto: its loop's own `nodes/<step>.md`, or a shared front door step's `front-door/<step>.md`.
const HOWTO = /^(nodes|front-door)\/[a-z]+(-[a-z]+)*\.md$/u;
/** Where the folder of a shared front door step's how-to is, relative to the plugin root. */
export const FRONT_DOOR_HOWTOS = 'loop-kit/nodes/front-door';

/** A node's howto as a path relative to the plugin root: `front-door/<step>.md` is loop-kit's, `nodes/` the loop's. */
export function howtoPath(loop, howto) {
  return howto.startsWith('front-door/') ? `${FRONT_DOOR_HOWTOS}/${howto.slice('front-door/'.length)}` : `loops/${loop}/${howto}`;
}

/** The steps whose proofs make a piece of this loop built: its `builtBy`, or BUILT_BY. */
export const builtByOf = (graph) => graph?.builtBy ?? BUILT_BY;

const isKebab = (text) => /^[a-z]+(-[a-z]+)*$/u.test(String(text));

/** The ways in that take this node: its own list, or every way of the graph. */
export function waysOf(graph, node) {
  return node.ways ?? Object.keys(graph.ways ?? {});
}

/** Whether the node must run on this way in. `required` is a boolean, or one boolean per way. */
export function isRequired(node, way) {
  return typeof node.required === 'boolean' ? node.required : node.required?.[way] === true;
}

/** Whether the node is optional on at least one way it takes, and so needs a `decide` rule or a `runWhen`. */
export function isOptionalSomewhere(graph, node) {
  return waysOf(graph, node).some((way) => !isRequired(node, way));
}

/** Whether `fact` is one a `decide` rule may name in this graph: one of FACTS, or `way:<one of its ways>`. */
export function isFact(graph, fact) {
  const text = String(fact ?? '');
  if (text.startsWith('way:')) return Object.keys(graph.ways ?? {}).includes(text.slice('way:'.length));
  return FACTS.includes(text);
}

// The problems of a node's `decide` and `runWhen`: an optional work step that is not a check or onFail step has one
// or both, and no other step has either.
function decideProblems(graph, node, where) {
  const problems = [];
  const needsOne = node.group === 'work' && !node.check && !node.onFail && isOptionalSomewhere(graph, node);
  const has = node.decide !== undefined || node.runWhen !== undefined;
  if (!needsOne && has) problems.push(`${where}: decide and runWhen are only for an optional work step that is not a check or onFail step`);
  if (needsOne && !has) problems.push(`${where}: an optional step has decide (a fact the code reads), runWhen (the rule the scope applies), or both, not neither`);
  if (node.runWhen !== undefined && String(node.runWhen).length < 20) problems.push(`${where}: runWhen says, in a sentence, when the step runs`);
  if (node.decide !== undefined) {
    const entries = Object.entries(node.decide ?? {});
    const [mode, fact] = entries[0] ?? [];
    if (entries.length !== 1 || !['run', 'skip'].includes(mode)) problems.push(`${where}: decide is { "run": "<fact>" } or { "skip": "<fact>" }`);
    else if (!isFact(graph, fact)) problems.push(`${where}: decide names a fact, one of ${[...FACTS, 'way:<way>'].join(', ')}, not ${fact}`);
  }
  return problems;
}

// Every node a run can reach from `id` by following `next`, ways back left out.
function forwardFrom(byId, id, seen = new Set()) {
  for (const to of byId.get(id)?.next ?? []) {
    if (seen.has(to)) continue;
    seen.add(to);
    forwardFrom(byId, to, seen);
  }
  return seen;
}

function nodeProblems(graph, node, ids) {
  const where = `node ${node.id}`;
  const problems = [];
  if (!isKebab(node.id)) problems.push(`${where}: id is not kebab-case`);
  if (String(node.does ?? '').length < 10) problems.push(`${where}: says what it does in a sentence`);
  if (!GROUPS.includes(node.group)) problems.push(`${where}: group is one of ${GROUPS.join(', ')}`);
  if (!PHASES.includes(node.phase)) problems.push(`${where}: phase is one of ${PHASES.join(', ')}`);
  if (!RUNS.includes(node.runs)) problems.push(`${where}: runs is one of ${RUNS.join(', ')}`);
  if (node.kind !== undefined && !KINDS.includes(node.kind)) problems.push(`${where}: kind is one of ${KINDS.join(', ')}`);
  if (!Array.isArray(node.next)) problems.push(`${where}: next is a list`);
  for (const to of node.next ?? []) if (!ids.has(to)) problems.push(`${where}: next names unknown node ${to}`);
  if (node.kind === 'pieces' && !graph.frontDoor) problems.push(`${where}: only a front door runs the pieces`);
  if (node.kind === 'pieces' && !PHASES.includes(node.pieces)) problems.push(`${where}: pieces names the phase it runs, one of ${PHASES.join(', ')}`);
  if (node.howto !== undefined && !HOWTO.test(String(node.howto))) problems.push(`${where}: howto is nodes/<step>.md, or front-door/<step>.md for a step every front door shares`);
  if (node.own !== undefined && (node.group !== 'shared' || String(node.own).length < 10)) problems.push(`${where}: own says, in a sentence, the part of a shared step only this loop does`);
  if (node.skip !== undefined && String(node.skip).length < 10) problems.push(`${where}: skip says, in a sentence, when this required step may still be skipped`);
  if (node.check !== undefined && (node.check !== true || node.group !== 'work' || node.onFail)) problems.push(`${where}: check is true only on a work step that checks built work; a shared or onFail step is never one`);

  const ways = Object.keys(graph.ways ?? {});
  for (const way of node.ways ?? []) if (!ways.includes(way)) problems.push(`${where}: ways names unknown way ${way}`);
  if (typeof node.required === 'object' && node.required !== null) {
    for (const [way, value] of Object.entries(node.required)) {
      if (!ways.includes(way)) problems.push(`${where}: required names unknown way ${way}`);
      if (typeof value !== 'boolean') problems.push(`${where}: required for ${way} is true or false`);
    }
  } else if (typeof node.required !== 'boolean') {
    problems.push(`${where}: required is true or false, or one of them per way`);
  }

  problems.push(...decideProblems(graph, node, where));

  if (SHARED_STEPS.includes(node.id) && node.group !== 'shared') problems.push(`${where}: is a shared step`);
  if (SHARED_STEPS.includes(node.id) && node.required !== true) problems.push(`${where}: a shared step always runs`);
  if (node.spread !== undefined && (node.id !== 'build' || node.spread !== true)) problems.push(`${where}: spread is true, only on a build step`);
  if (node.autoSkip !== undefined && (node.id !== 'approve' || node.autoSkip !== true || !node.skip)) problems.push(`${where}: autoSkip is true, only on an approve whose skip always holds`);
  // A step that only a failed check reaches is never decided by the scope.
  if (node.onFail && node.required !== false) problems.push(`${where}: an onFail step is required: false`);
  return problems;
}

/** Every way the graph breaks the contract, as one line each. An empty list means it holds. */
export function graphProblems(graph) {
  const problems = [];
  if (!isKebab(graph?.loop) || !String(graph.loop).endsWith('-loop')) problems.push('loop is the loop name, ending in -loop');
  if (graph?.frontDoor) {
    if (!Array.isArray(graph.builds) || graph.builds.length) problems.push('a front door builds nothing itself: builds is []');
  } else if (!Array.isArray(graph?.builds) || !graph.builds.length) {
    problems.push('builds lists the kinds of thing this loop builds');
  }
  if (!graph?.ways || !Object.keys(graph.ways).length) problems.push('ways lists the ways in, each with a line');
  if (graph?.makesNew !== undefined && typeof graph.makesNew !== 'boolean') problems.push('makesNew is true or false: false when the loop only changes things that exist');
  for (const flag of FLAGS) if (graph?.[flag] !== undefined && typeof graph[flag] !== 'boolean') problems.push(`${flag} is true or false`);
  const nodes = Array.isArray(graph?.nodes) ? graph.nodes : [];
  if (!nodes.length) return [...problems, 'nodes lists the steps'];

  const ids = new Set(nodes.map((node) => node.id));
  if (graph.builtBy !== undefined) {
    if (!Array.isArray(graph.builtBy) || !graph.builtBy.length) problems.push('builtBy lists the steps whose proofs make a piece built');
    else for (const step of graph.builtBy) if (!ids.has(step)) problems.push(`builtBy names unknown step ${step}`);
  }
  if (ids.size !== nodes.length) problems.push('one node per id');
  for (const id of SHARED_STEPS) if (!ids.has(id)) problems.push(`the shared step ${id} is missing`);
  for (const node of nodes) problems.push(...nodeProblems(graph, node, ids));

  const byId = new Map(nodes.map((node) => [node.id, node]));
  const onFail = new Set(nodes.filter((node) => node.onFail).map((node) => node.id));
  for (const node of nodes) {
    if (node.onFail) continue;
    for (const to of node.next ?? []) if (onFail.has(to)) problems.push(`node ${node.id}: ${to} runs only on a failed check, so it is reached by a way back, not by next`);
  }

  const back = Array.isArray(graph.back) ? graph.back : [];
  for (const way of back) {
    const name = `way back ${way.from} → ${way.to}`;
    if (!ids.has(way.from) || !ids.has(way.to)) problems.push(`${name}: names an unknown node`);
    // The engine sends every failed check to the loop's round step, and its next is where the piece starts again.
    if (!ROUND_STEPS.includes(way.to) || !onFail.has(way.to)) problems.push(`${name}: a way back goes to the loop's onFail round step, ${ROUND_STEPS.join(' or ')}`);
    if (!Number.isInteger(way.limit) || way.limit < 1) problems.push(`${name}: limit is a whole number of rounds`);
    if (!COUNTED_PER.includes(way.per)) problems.push(`${name}: per is one of ${COUNTED_PER.join(', ')}`);
  }

  const endings = nodes.filter((node) => !node.onFail && !(node.next ?? []).length).map((node) => node.id);
  if (endings.length !== 1 || endings[0] !== 'finish') problems.push(`only finish ends the run (ends now: ${endings.join(', ') || 'none'})`);

  if (graph.frontDoor) {
    for (const phase of PHASES) {
      const count = nodes.filter((node) => node.kind === 'pieces' && node.pieces === phase).length;
      if (count !== 1) problems.push(`a front door has one pieces step for the ${phase} phase (has ${count})`);
    }
  }

  // A way back that used its limit goes to escalate, so a loop with ways back has one.
  if (back.length && !onFail.has('escalate')) problems.push('a loop with ways back has an onFail escalate step');

  if (byId.has('start')) {
    const reached = forwardFrom(byId, 'start');
    for (const to of [...back.map((way) => way.to), ...(back.length ? ['escalate'] : [])]) {
      reached.add(to);
      forwardFrom(byId, to, reached);
    }
    for (const id of ids) if (id !== 'start' && !reached.has(id)) problems.push(`node ${id}: nothing reaches it`);
  }

  // Only read-only work may run before the yes, and nothing that needs the yes may run before it.
  if (byId.has('approve')) {
    const afterYes = forwardFrom(byId, 'approve');
    for (const node of nodes) {
      if (node.group !== 'work' || node.onFail) continue;
      if (node.phase === 'before-yes' && afterYes.has(node.id)) problems.push(`node ${node.id}: is before-yes but comes after approve`);
      if (node.phase === 'after-yes' && !afterYes.has(node.id)) problems.push(`node ${node.id}: is after-yes but does not come after approve`);
    }
  }
  return problems;
}
