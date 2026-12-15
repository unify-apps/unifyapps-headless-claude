// What an object piece owes at the finish of a graph run with checks on: loop-kit's finish gate
// (loop-kit/run/finish.mjs) runs finishProblems below for every object-build-loop piece that chose `prove`; the
// graph's dataChecks says the loop owes it. Copied from the loop orchestrator's lib/finish-data.mjs and the
// dataProblems rule and objectAccepts of its lib/finish.mjs; the twin test keeps the two the same until the
// orchestrator's copy is gone.
//
// The finish gate of an object piece of a build run (object-build-loop, with checks on): `loops run finish`
// refuses while an item has no proof. An object piece builds no page, so it is not held to the page checks in
// finish.mjs; it is held to the files object-build-loop's own steps write in the piece's folder:
//   dependents.json         Find what uses it: { objects, users, notChecked } (notChecked is never left out)
//   data/undo-log.jsonl     test changes, each undone before the end (loop-kit/run/data-undo.mjs)
//   evidence/object-<id>.json, evidence/rows-<id>.json   object-loop.mjs diff, and compare or count
//   evidence/automation-<id>.json, page-<id>.json, code-app-<id>.json   object-loop.mjs proof: a test run, a data source, a source read
//   move.json, dependents-after.json   a move's old/new pairs, and the second scan of the old objects
import fs from 'node:fs';
import path from 'node:path';
import { readJson } from '../../../loop-kit/run/paths.mjs';
import { entriesOf } from '../../../loop-kit/run/data-undo.mjs';

export const DEPENDENTS_FILE = 'dependents.json';
// Which proof a done task of each kind needs, and the object-loop.mjs command that writes it.
const PROOF = Object.freeze({
  object: { prefix: 'object-', check: 'object diff', how: 'object-loop.mjs diff --object <id> --run RUN --planned <fields>' },
  record: { prefix: 'rows-', check: 'rows', how: 'object-loop.mjs compare (rows from a file or the plan\'s list) or count (rows set by a rule)' },
  automation: { prefix: 'automation-', check: 'test run', how: 'a test run on ZZ_LOOP_ records, then object-loop.mjs proof --kind automation' },
  deploy: { prefix: 'automation-', check: 'test run', how: 'the deployed version read back, then object-loop.mjs proof --kind automation' },
  'page-bind': { prefix: 'page-', check: 'data source', how: 'get_data_sources, then object-loop.mjs proof --kind page' },
  'code-app': { prefix: 'code-app-', check: 'source', how: 'the source read back naming the new object, then object-loop.mjs proof --kind code-app' },
});
const CHECK_OF_FILE = [['rows-', 'rows'], ['object-', 'object diff'], ['automation-', 'test run'], ['page-', 'data source'], ['code-app-', 'source']];

const lower = (value) => String(value ?? '').trim().toLowerCase();

/** Pure: true when a piece of evidence is about the object a task names, by id or by name. */
export function evidenceFits(evidence, task) {
  const ids = [task.entity?.id, task.entity?.objectId, task.result?.ids?.entity].filter(Boolean).map(lower);
  const names = [task.entity?.name, task.entity?.object].filter(Boolean).map(lower);
  return ids.includes(lower(evidence.object)) || (evidence.objectName != null && names.includes(lower(evidence.objectName)));
}

/** Pure: what a move leaves on each old object: the users the second scan still finds, past the excluded ones. */
export function moveLeftovers(move, after) {
  if (!move) return [];
  if (!after) return [{ problem: 'a move needs its second scan: object-loop.mjs dependents --after on the old objects' }];
  const excluded = new Set((move.excluded ?? []).map(lower));
  return (move.pairs ?? []).flatMap((pair) => (after.users ?? [])
    .filter((user) => lower(user.object) === lower(pair.old) && !excluded.has(lower(user.id)))
    .map((user) => ({ old: pair.old, problem: `${user.kind} ${user.name ?? user.id} still ${user.writes ? 'writes' : 'reads'} the old object ${pair.old}: repoint it to ${pair.new}, exclude it in move.json with the person's yes, or log their accept (check "move")` })));
}

/**
 * Pure: what stops an object piece from finishing. `plans` are its plan reads ({ id, tasks }),
 * `dependents` the parsed dependents.json (or null), `pendingUndo` the test changes not yet undone,
 * `accepted` the escalation answers ({ target, check, reason }) that turn a gap into a "Not checked:" line.
 */
export function dataFinishProblems({ plans, dependents, pendingUndo = [], accepted = [], evidence = [], move = null, after = null }) {
  const problems = [];
  const notChecked = accepted.map((item) => `${item.target}: ${item.check} (${item.reason})`);
  const wasAccepted = (names, check) => accepted.some((item) => item.check === check && names.map(lower).includes(lower(item.target)));

  if (!plans.length) problems.push('No plan: the piece names the plan it ran in its plan.json, at its approve.');
  if (!dependents) {
    problems.push(`No ${DEPENDENTS_FILE}: run Find what uses it (object-build-loop step 3) before the plan approval.`);
  } else if (!Array.isArray(dependents.notChecked)) {
    // "Nothing uses it" is never proven by a search that cannot see the whole tenant, so the list is always written.
    problems.push(`${DEPENDENTS_FILE} has no notChecked list: write what the search could not reach, even when it is one line.`);
  }
  const tasks = plans.flatMap((plan) => plan.tasks ?? []);
  for (const task of tasks.filter((item) => item.status === 'done' && PROOF[item.kind])) {
    const proof = PROOF[task.kind];
    const name = task.entity?.name ?? task.entity?.id ?? task.id;
    if (wasAccepted([name, task.id], proof.check)) continue;
    const found = evidence.filter((item) => item.file.startsWith(proof.prefix) && evidenceFits(item, task));
    if (!found.length) problems.push(`${task.id} (${task.kind} ${name}): no ${proof.check} evidence. Run ${proof.how}.`);
  }
  // Rows are written by a plan task, never by the loop itself: rows evidence with no record task behind it means
  // the rows went in outside the plan (a live run loaded 20,000 rows from the main session).
  // A batch load is an automation task whose entity is the automation, so its text names the object instead.
  const namesObject = (task, item) => [item.object, item.objectName].filter(Boolean)
    .some((name) => lower(`${task.title ?? ''} ${task.body ?? ''}`).includes(lower(name)));
  const writesRows = (task, item) => (task.kind === 'record' && evidenceFits(item, task)) || (task.kind === 'automation' && namesObject(task, item));
  for (const item of evidence.filter((entry) => entry.file.startsWith('rows-'))) {
    if (tasks.some((task) => writesRows(task, item))) continue;
    problems.push(`${item.objectName ?? item.object}: rows were written outside the plan. Rows are a record task (ua:fde-agent) or a batch automation task (ua:automation-agent): add it with plan revise, or say why in an escalation.`);
  }
  for (const item of evidence.filter((entry) => entry.ok === false)) {
    const check = CHECK_OF_FILE.find(([prefix]) => item.file.startsWith(prefix))?.[1] ?? 'proof';
    if (wasAccepted([item.objectName, item.object].filter(Boolean), check)) continue;
    problems.push(`${item.objectName ?? item.object}: ${check} did not pass (${item.line ?? item.file}). Fix it and check again, or escalate.`);
  }
  // A move the person paused or accepted as it stands (an escalation answer with check "move" on the old object) is not refused.
  for (const leftover of moveLeftovers(move, after)) {
    if (!wasAccepted([leftover.old], 'move')) problems.push(leftover.problem);
  }
  for (const entry of pendingUndo) {
    problems.push(`test change ${entry.id} (${entry.object} ${entry.record}${entry.field ? ` ${entry.field}` : ''}) is not undone: data-undo.mjs plan says how, then mark-restored with the read-back.`);
  }
  return { problems, notChecked, items: tasks.filter((task) => task.status === 'done').length };
}

/** An object piece's own files, in its folder, read for dataFinishProblems. */
export function dataRunFiles(runDir) {
  return {
    dependents: readJson(path.join(runDir, DEPENDENTS_FILE)),
    evidence: evidenceIn(path.join(runDir, 'evidence')),
    move: readJson(path.join(runDir, 'move.json')),
    after: readJson(path.join(runDir, 'dependents-after.json')),
    pendingUndo: entriesOf(runDir).filter((entry) => entry.status === 'pending'),
  };
}

/** Every evidence file object-loop.mjs wrote, with its file name; one that does not parse counts as not passed. */
function evidenceIn(dir) {
  let files = [];
  try { files = fs.readdirSync(dir).filter((file) => /^(object|rows|automation|page|code-app)-.+\.json$/u.test(file)).sort(); } catch { return []; }
  return files.map((file) => ({ ...(readJson(path.join(dir, file)) ?? { ok: false, line: 'not valid JSON' }), file }));
}

const chosen = (piece, step) => piece.steps.some((item) => item.step === step);

// The accepts an object piece's escalations wrote in its check proofs' `answers`, as finish-data reads them: an
// accept or a park that names the `target` and the `check` it lets go.
export function objectAccepts(proofs) {
  return proofs.flatMap((proof) => proof?.answers ?? []).filter((answer) => ['accept', 'park'].includes(answer.answer) && answer.target && answer.check)
    .map((answer) => ({ target: answer.target, check: answer.check, reason: answer.why ?? 'accepted at the escalation' }));
}

/** An object piece's gaps as finish problems; none unless the graph owes data checks and the piece chose `prove`. */
export function finishProblems({ piece, graph, plan, runDir, proofOf }) {
  if (!graph?.dataChecks || !chosen(piece, 'prove')) return [];
  const files = dataRunFiles(path.join(runDir, piece.id));
  return dataFinishProblems({
    plans: plan ? [plan] : [], ...files,
    // A new object has nothing to find, so its scope skips Find what uses it; there is no dependents.json to read.
    dependents: chosen(piece, 'uses') ? files.dependents : { notChecked: [] },
    accepted: objectAccepts([proofOf(piece.id, 'prove'), proofOf(piece.id, 'rescan')]),
  }).problems.map((line) => `${piece.id}: ${line}`);
}
