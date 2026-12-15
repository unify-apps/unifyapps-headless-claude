// Which builder tasks of a build run may be sent now, across every piece's own plan. Pure.
//
// Each piece saves its own plan as soon as its tasks are written, so a task can start the moment the work it needs is
// done, even when that work is in another piece's plan. Inside one plan, `plan ready` already
// starts a task once its own dependsOn are done, and keeps the run within its builder slots (AGENTS_AT_ONCE counts
// the builders of the session's other plans too). What it cannot see is a wait on another plan's task, so this file
// releases a task only when its waits in other pieces are done, and `plan ready --only` sends just those.
//
// The tasks are the plan's own: every pending task of the plan's local copy, in plan order, so a task `plan revise`
// added after the draft (a fix, a deploy, a publish) is released too. A task's waits on other pieces come from the
// piece's tasks.json, for the tasks it lists:
//   "after": ["p1.t2"]   it waits for task t2 of piece p1's plan;
//   "after": ["p1"]      it waits until piece p1 is built, as the default below, for that piece only: a page that
//                        needs the objects but not the AI agent its app also shows names only the objects;
//   no "after"           it waits until every piece its piece dependsOn is built (the piece-level default): its
//                        build step has its proof, and its deploy step too when it chose one (isBuilt in
//                        lib/steps.mjs). Not finished: a piece's finish proof comes last, after its summary.
//   "after": []          it waits for no other piece (an app's own "create app").
// A task tasks.json does not list was added to the saved plan by `plan revise`: it waits for no other piece.

/** A task's waits in other pieces, as { piece, task } pairs (`task` null for a whole piece); null when it names none. */
function namedWaits(task) {
  if (!Array.isArray(task.after)) return null;
  return task.after.map((target) => {
    const [piece, taskId] = String(target).split('.');
    return { piece, task: taskId ?? null };
  });
}

/**
 * The tasks each piece may send now, and why the rest wait.
 *
 * `pieces` maps a piece id to `{ dependsOn, built, tasks, plan }`: `built` whether the pieces that wait on it may
 * start (lib/steps.mjs isBuilt), `tasks` the piece's tasks.json (each with its id and an optional `after`), `plan`
 * null until the piece's plan is saved, else `{ id, statusOf: { <taskId>: status } }` with every task of the plan,
 * in plan order.
 * Returns `{ release: [{ piece, plan, tasks }], waiting: [{ piece, task, on }], problems }`; a piece appears in
 * `release` only with at least one task to send.
 */
export function releasedTasks(pieces) {
  const problems = [];
  const isDone = (piece, taskId) => pieces[piece]?.plan?.statusOf?.[taskId] === 'done';

  const release = [];
  const waiting = [];
  for (const [id, piece] of Object.entries(pieces)) {
    if (!piece.plan) continue;
    const ready = [];
    const drafted = new Map((piece.tasks ?? []).map((task) => [task.id, task]));
    for (const [taskId, status] of Object.entries(piece.plan.statusOf ?? {})) {
      if (status !== 'pending') continue;
      if (!drafted.has(taskId)) { ready.push(taskId); continue; }
      const task = drafted.get(taskId);
      const named = namedWaits(task);
      for (const wait of named ?? []) {
        const name = wait.task ? `${wait.piece}.${wait.task}` : wait.piece;
        if (wait.piece === id || !pieces[wait.piece]) problems.push(`${id}.${task.id}: after names ${name}, which is not ${wait.task ? 'a task of ' : ''}another piece`);
        else if (wait.task && !(pieces[wait.piece].tasks ?? []).some((other) => other.id === wait.task)) problems.push(`${id}.${task.id}: after names ${name}, which ${wait.piece}'s tasks.json does not hold`);
      }
      const waitDone = (wait) => (wait.task ? isDone(wait.piece, wait.task) : Boolean(pieces[wait.piece]?.built));
      const open = named
        ? named.filter((wait) => !waitDone(wait)).map((wait) => (wait.task ? `${wait.piece}.${wait.task}` : wait.piece))
        : (piece.dependsOn ?? []).filter((other) => !pieces[other]?.built);
      if (open.length) waiting.push({ piece: id, task: task.id, on: open });
      else ready.push(task.id);
    }
    if (ready.length) release.push({ piece: id, plan: piece.plan.id, tasks: ready });
  }
  return { release, waiting, problems };
}
