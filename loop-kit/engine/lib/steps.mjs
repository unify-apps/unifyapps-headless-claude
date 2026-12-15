// What a build run's pieces do, read from its scope, each piece's graph and the proof files on disk. Pure.
//
// It keeps no state of its own: a step is done when its proof file `<run>/<piece>/proofs/<step>.json` holds a proof
// of the right shape (proofProblem), and a piece is finished when its `finish` proof does. Every piece walks its steps
// at once, in graph order, one at a time, its plan included: what it waits for in other pieces holds back its builder
// tasks, not its steps (lib/release.mjs decides which tasks go). A piece that waits for another waits until that one
// is built (isBuilt), not finished: its finish proof comes last, after its summary, and a live run's pages waited 4.5
// minutes on the objects piece's.
//
// Once a piece's approve has its proof, its plan is saved: a planning step chosen only after that (checks turned on
// later bring back the detailed plan's steps) has no plan left to feed, so it is left out. A check step that gets
// ready for the checks (acceptance lines) still runs: it writes what the checks read.
import { approvalOn, checksOn, chosenSteps, decisionOf, pieceOrder, stepsOnWay } from './scope.mjs';
import { builtByOf, howtoPath, isRequired } from './graph.mjs';

// The answers an escalation records, one per issue, in `answers` of the proof it settles.
export const ANSWERS = Object.freeze(['accept', 'park', 'more', 'stop']);

const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const saysSomething = (value) => typeof value === 'string' && value.trim().length > 0;

/**
 * What is wrong with one step's proof, or null when it counts. `node` is the step's graph node, `text` the proof
 * file's contents. A proof is a JSON object; `{ "skipped": true }` says why; a check step's proof lists its `issues`;
 * an escalate step's proof, and any proof that holds them, lists `answers` as `{ issue, answer, why? }`, `answer` one
 * of ANSWERS. These are the keys the finish gate and the steps read; the rest of a proof is the how-to's.
 */
export function proofProblem(node, text) {
  let proof;
  try { proof = JSON.parse(text); } catch { return 'is not JSON'; }
  if (!isObject(proof)) return 'is not a JSON object';
  if (proof.skipped !== undefined) {
    if (proof.skipped !== true) return 'skipped is true or left out';
    if (!saysSomething(proof.why)) return 'a skipped step says why, in "why"';
  }
  if (node?.check && proof.skipped !== true && !Array.isArray(proof.issues)) return 'a check step\'s proof lists what it found in "issues": [], empty when it passed';
  if (node?.id === 'escalate' && !Array.isArray(proof.answers)) return 'an escalation\'s proof lists the person\'s answers in "answers"';
  if (proof.answers !== undefined) {
    if (!Array.isArray(proof.answers)) return '"answers" is a list';
    for (const [index, answer] of proof.answers.entries()) {
      if (!isObject(answer) || !saysSomething(answer.issue)) return `answers[${index}] names its "issue"`;
      if (!ANSWERS.includes(answer.answer)) return `answers[${index}].answer is one of ${ANSWERS.join(', ')}`;
      if (answer.why !== undefined && typeof answer.why !== 'string') return `answers[${index}].why is the person's words`;
    }
  }
  return null;
}

/**
 * Whether the pieces that depend on this one may start their tasks: every chosen step of the graph's `builtBy` has
 * its proof. A piece whose loop chose none of them (no graph, no way) counts as built only once it has finished.
 */
export function isBuilt({ graph, piece, checks, proofs }) {
  const builtBy = builtByOf(graph);
  const steps = graph ? chosenSteps(graph, piece, checks).filter((step) => builtBy.includes(step)) : [];
  return steps.length ? steps.every((step) => proofs.has(step)) : proofs.has('finish');
}

/**
 * Where a step's how-to is, relative to the plugin root; null for a step the front door already did. A shared step
 * with no part of its own is the front door's: start and scope are done once for every piece, and approve is done
 * per piece by the how-to `frontDoor` (the run's front door graph, `"frontDoor": true`) names for that step.
 */
export function howtoOf(loop, node, frontDoor) {
  if (node.howto) return howtoPath(loop, node.howto);
  if (node.group !== 'shared' || node.own) return `loops/${loop}/nodes/${node.id}.md`;
  if (node.phase === 'before-yes') return null;
  if (!frontDoor?.loop) throw new Error(`${loop}.${node.id} is the front door's step, and no graph says "frontDoor": true`);
  const doorNode = frontDoor.nodes?.find((item) => item.id === node.id);
  return doorNode?.howto ? howtoPath(frontDoor.loop, doorNode.howto) : `loops/${frontDoor.loop}/nodes/${node.id}.md`;
}

/**
 * The run's front door graph: the one `scope.frontDoor` names, else the first graph that says `"frontDoor": true`
 * (a scope written before a run named its front door is a build-loop run). Null when there is none.
 */
export function frontDoorOf(scope, graphs) {
  const named = scope?.frontDoor ? graphs[scope.frontDoor] : null;
  if (named?.frontDoor) return named;
  return Object.values(graphs).find((graph) => graph?.frontDoor) ?? null;
}

/** Why a step on the piece's way is left out: checks being off, the fact that decides it, or the front door's call. */
function skipReason(node, piece, checks) {
  if (node.check && !checks) return 'a check: checks run only when the person asks for them';
  const decision = decisionOf(node, piece, checks);
  if (decision) return decision.fact;
  const call = piece.steps?.[node.id];
  return call?.run === false ? String(call.why ?? '') : 'not called to run';
}

/**
 * One piece's steps: `chosen` in graph order (each with its how-to and whether its proof exists), `skipped` with
 * the reason, `next` (the first chosen step with no proof), `waitsFor` (the pieces it depends on that are not
 * built yet) and `limits` (each way back from a chosen step: its round step, its rounds and what they are counted per).
 * `proofs` is the set of step ids that have a proof; `built` and `finished` the sets of pieces.
 */
export function pieceSteps({ id, piece, graph, checks, proofs, built, finished, frontDoor, approval = false }) {
  const chosen = new Set(chosenSteps(graph, piece, checks));
  const planSaved = proofs.has('approve');
  const steps = [];
  const skipped = [];
  for (const node of stepsOnWay(graph, piece)) {
    if (!chosen.has(node.id)) { skipped.push({ step: node.id, why: skipReason(node, piece, checks) }); continue; }
    if (planSaved && node.group === 'work' && node.phase === 'before-yes' && !node.check && !proofs.has(node.id)) {
      skipped.push({ step: node.id, why: 'chosen after the plan was saved: the plan it feeds already exists' });
      continue;
    }
    const howto = howtoOf(graph.loop, node, frontDoor);
    // The front door's start and scope covered this piece's: they need no proof of the piece's own. An approve that
    // always saves no plan (`autoSkip`) is done too while approval is off: its skipped proof would only repeat `skip`.
    const autoSkipped = node.id === 'approve' && node.autoSkip === true && !approval;
    const done = howto === null || autoSkipped || proofs.has(node.id);
    steps.push({ step: node.id, howto, phase: node.phase, runs: node.runs, required: isRequired(node, piece.way), done, door: howto === null });
  }
  const waitsFor = (piece.dependsOn ?? []).filter((other) => !built.has(other));
  const next = steps.find((step) => !step.done) ?? null;
  const limits = (graph.back ?? []).filter((way) => steps.some((step) => step.step === way.from)).map(({ from, to, limit, per }) => ({ from, to, limit, per }));
  return { id, loop: piece.loop, name: piece.name, way: piece.way, steps, skipped, limits, next: next?.step ?? null, waitsFor, finished: finished.has(id) };
}

/**
 * The whole run: every piece, each after what it depends on, with its next step and what it waits for.
 * `proofsOf(piece)` answers the set of step ids with a proof that counts; `graphs` maps a loop to its graph, the
 * front door's among them. A piece `canGo` until it is finished, once every piece it depends on whose loop goes first
 * (`"goesFirst": true`, the objects) has saved its plan (`heldFor` names those that have not; its `next` is null
 * meanwhile); `waitsFor` names what holds its tasks back.
 */
export function runSteps({ scope, graphs, proofsOf }) {
  const checks = checksOn(scope);
  const frontDoor = frontDoorOf(scope, graphs);
  const ids = pieceOrder(scope) ?? Object.keys(scope?.pieces ?? {});
  const loopOf = (id) => graphs[scope.pieces[id]?.loop];
  const finished = new Set(ids.filter((id) => proofsOf(id).has('finish')));
  const built = new Set(ids.filter((id) => isBuilt({ graph: loopOf(id), piece: scope.pieces[id], checks, proofs: proofsOf(id) })));
  // A piece takes no step until each piece it depends on whose loop goes first has saved its plan (its approve
  // proof), so that builder is sent before anything else is drafted: the other drafts copy the objects' ids. A wait
  // on any other piece holds back only tasks (lib/release.mjs): a live run held the app's whole plan, its "create
  // app" task and the pages that do not need it, behind the AI agent's plan.
  const planned = new Set(ids.filter((id) => proofsOf(id).has('approve')));
  const goesFirst = (other) => loopOf(other)?.goesFirst === true;
  const pieces = ids.filter((id) => loopOf(id)).map((id) => {
    const answer = pieceSteps({ id, piece: scope.pieces[id], graph: loopOf(id), checks, proofs: proofsOf(id), built, finished, frontDoor, approval: approvalOn(scope) });
    const heldFor = answer.finished ? [] : (scope.pieces[id].dependsOn ?? []).filter((other) => goesFirst(other) && !planned.has(other));
    return heldFor.length ? { ...answer, next: null, heldFor, canGo: false } : { ...answer, heldFor, canGo: !answer.finished };
  });
  return { checks, approval: approvalOn(scope), pieces, allFinished: pieces.length > 0 && pieces.every((piece) => piece.finished && !piece.next) };
}
