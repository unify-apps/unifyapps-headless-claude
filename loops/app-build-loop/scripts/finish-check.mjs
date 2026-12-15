// What an app piece owes at the finish of a graph run with checks on: each page it built has its page review (or the
// quality step settled it with the person) and its browser check result. loop-kit's finish gate
// (loop-kit/run/finish.mjs) runs it for every app-build-loop piece; the graph's pageChecks says the loop owes them.
// Copied from the loop orchestrator's lib/finish.mjs (its pageChecks rule, builtPagesOf and pageReviewed); the twin
// test keeps the two the same until the orchestrator's copy is gone.
import path from 'node:path';

const chosen = (piece, step) => piece.steps.some((item) => item.step === step);
const pageKey = (page) => page.id ?? page.name;
const sameName = (left, right) => String(left ?? '').trim().toLowerCase() === String(right ?? '').trim().toLowerCase();

/** Pure: the pages a plan built, one per done page-layout task, with the id its builder reported. */
export function builtPagesOf(tasks) {
  return tasks
    .filter((task) => task.kind === 'page-layout' && task.status === 'done')
    .map((task) => ({ id: task.result?.ids?.entity ?? task.entity?.id ?? null, name: task.entity?.name ?? task.id }));
}

/** Pure: true when a page-review task of the plan judged this page and is done. */
export function pageReviewed(page, tasks) {
  return tasks.some((task) => task.kind === 'page-review' && task.status === 'done'
    && ((page.id && (task.entity?.id === page.id || task.result?.ids?.entity === page.id)) || sameName(task.entity?.name, page.name)));
}

/** The pages a piece built that still owe a check, as finish problems; none when the graph owes no page checks. */
export function finishProblems({ piece, graph, plan, proofOf, hasFile }) {
  const problems = [];
  if (!graph?.pageChecks || !plan) return problems;
  const settled = new Set((proofOf(piece.id, 'quality')?.pages ?? []).flatMap((page) => [page.id, page.name].filter(Boolean)));
  for (const page of builtPagesOf(plan.tasks ?? [])) {
    if (!page.id) { problems.push(`${piece.id}: ${page.name}'s page-layout task reported no page id, so no check can be matched to it. Read the task back and record the id.`); continue; }
    if (chosen(piece, 'quality') && !pageReviewed(page, plan.tasks) && !settled.has(page.id) && !settled.has(page.name)) {
      problems.push(`${piece.id}: ${page.name} (${page.id}) has no done page-review and the quality step did not settle it.`);
    }
    if (chosen(piece, 'browser-checks') && !hasFile(path.join(piece.id, 'checks', pageKey(page), 'result.json'))) {
      problems.push(`${piece.id}: ${page.name} (${page.id}) has no browser check result (${piece.id}/checks/${page.id}/result.json).`);
    }
  }
  return problems;
}
