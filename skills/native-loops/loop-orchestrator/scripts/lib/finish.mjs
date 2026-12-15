// The finish gate, `loops run finish`: a build or fix run may say done only when every check its stop
// fact names has a result. A stage written only in a skill gets skipped in real runs, so this script,
// not the loop's text, decides. What must be checked comes from what the loop cannot skip writing: the
// run's plans (the pages built and their page-review), the design store (which pages have a spec), the
// device queue (every request the run queued), and the issue lists `loops issues split` and the
// reproduce stage wrote (every issue a job fixed needs a retest or replay that closed it). A fix run
// also owes the same-bug sweep (sweep.mjs): every fix that passed was swept, every match closed.
// What the person accepted at an escalation is not refused: it is listed under "Not checked:".
// A build or fix run also ends only when every job on the board is done or parked (board.mjs's live count).
import fs from 'node:fs';
import path from 'node:path';
import { blockError, devicePool, ua } from './blocks.mjs';
import { countedJobsOf, isStartable, liveColumnOf, liveCountOf, liveCountTable, logCountIfMoved, renderBoard } from './board.mjs';
import { cliFailure } from './impact.mjs';
import { EXIT, failed, missing, plural } from './output.mjs';
import { readJson, writeJson } from './paths.mjs';
import { ownerOf, parseIssues } from './issues.mjs';
import { queueListArgs, requestsOf } from './queue.mjs';
import { appendEvent, logFile, readEvents } from './run-log.mjs';
import { parkedIdsOf, readSweeps, sweepProblems, sweepSummary } from './sweep.mjs';
import { readIndex } from '../../../native-design-spec/scripts/lib/store.mjs';
import { dataFinishProblems, dataRunFiles } from './finish-data.mjs';
import { fileURLToPath } from 'node:url';
import { graphsFor, readSteps } from '../../../../../loop-kit/engine/steps.mjs';
import { isEngineScope } from '../../../../../loop-kit/engine/lib/scope.mjs';

const PLUGIN_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');
const STEPS = path.join(PLUGIN_ROOT, 'loop-kit', 'engine', 'steps.mjs');
const TEST_DATA = path.join(PLUGIN_ROOT, 'loop-kit', 'engine', 'test-data.mjs');

const OPEN_TASK = new Set(['pending', 'running', 'failed']);
const chosen = (piece, step) => piece.steps.some((item) => item.step === step);
const pageKey = (page) => page.id ?? page.name;

/**
 * Pure: what stops a build front door run from finishing. Each piece walks its own chosen steps and runs its own plan.
 * `steps` is the `steps` command's answer for the run; `graphs` each piece's loop graph, whose `pageChecks` and
 * `dataChecks` say which checks its pieces owe with checks on; `runDir` the run folder the commands name; `plans` every plan in board.json (each piece's, and any older cleanup plan's,
 * `{ id, tasks }`); `piecePlans` each piece's plan id (its `plan.json`); `leftovers` the parsed leftovers.json, null
 * when cleanup never wrote it; `proofOf(piece, step)` a step's parsed proof; `hasFile(relative)` whether the run
 * folder holds a file; `dataProblems(piece, plan, uses)` an object piece's finish-data problems.
 *
 * Every run: no scope problem, every chosen step of every piece has its proof, every plan has no task left pending,
 * running or failed, and every test change is undone, kept or offered to the person. With checks asked for, the page and data rules too: each page
 * an app piece built has its page review (or the quality step settled it) and its browser check result, and an object
 * piece passes finish-data. A stopped or handed-off run owes only its cleanup.
 */
export function buildRunProblems({ steps, graphs = {}, runDir = '<run>', plans = [], piecePlans = {}, leftovers = null, proofOf = () => null, hasFile = () => false, dataProblems = () => [] }) {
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
    const plan = planById.get(piecePlans[piece.id]);
    const graph = graphs[piece.loop];
    if (graph?.pageChecks && plan) {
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
    }
    if (graph?.dataChecks && chosen(piece, 'prove')) problems.push(...dataProblems(piece.id, plan, chosen(piece, 'uses')).map((line) => `${piece.id}: ${line}`));
  }
  return problems;
}

// The accepts an object piece's escalations wrote in its check proofs' `answers`, as finish-data reads them: an
// accept or a park that names the `target` and the `check` it lets go.
export function objectAccepts(proofs) {
  return proofs.flatMap((proof) => proof?.answers ?? []).filter((answer) => ['accept', 'park'].includes(answer.answer) && answer.target && answer.check)
    .map((answer) => ({ target: answer.target, check: answer.check, reason: answer.why ?? 'accepted at the escalation' }));
}

/** The gate of a build front door run, read from its folder; `readPlanOf(id)` reads one plan ({ id, tasks }). */
export function buildRunFinishProblems(runDir, { pluginRoot = PLUGIN_ROOT, plans: planIds = [], readPlanOf = () => ({ tasks: [] }) } = {}) {
  const loopsDir = path.join(pluginRoot, 'loops');
  const steps = readSteps(runDir, { loopsDir, pluginRoot });
  const graphs = graphsFor(readJson(path.join(runDir, 'scope.json')), loopsDir);
  const plans = planIds.map((id) => ({ id, ...readPlanOf(id) }));
  const piecePlans = Object.fromEntries(steps.pieces.map((piece) => [piece.id, readJson(path.join(runDir, piece.id, 'plan.json'))?.plan ?? null]));
  const proofOf = (piece, step) => readJson(path.join(runDir, piece, 'proofs', `${step}.json`));
  return buildRunProblems({
    steps, graphs, runDir, plans, piecePlans, proofOf,
    leftovers: readJson(path.join(runDir, 'leftovers.json')),
    hasFile: (relative) => fs.existsSync(path.join(runDir, relative)),
    dataProblems: (piece, plan, uses) => {
      const files = dataRunFiles(path.join(runDir, piece));
      return dataFinishProblems({
        plans: plan ? [plan] : [], ...files,
        // A new object has nothing to find, so its scope skips Find what uses it; there is no dependents.json to read.
        dependents: uses ? files.dependents : { notChecked: [] },
        accepted: objectAccepts([proofOf(piece, 'prove'), proofOf(piece, 'rescan')]),
      }).problems;
    },
  });
}

// The browser checks every built page gets. The visual check is not here: it runs only on a page with a
// design spec, so it is asked for only where one was queued.
export const PAGE_CHECKS = Object.freeze({ WEB: ['interaction', 'a11y', 'responsive'], MOBILE: ['touch-feedback'] });
export const BUILDER_AGENTS = Object.freeze(['app-agent', 'code-app-agent', 'automation-agent', 'fde-agent', 'agent-builder', 'graph-agent']);
// Only these goals build or fix; the others write nothing a check could prove.
export const GATED_GOALS = Object.freeze(['build', 'fix']);

/** Pure: true when a dispatch's agent is a builder. A dispatch may log the agent's type (`ua:app-agent`)
 *  or its name, which holds the type (`590c3d-app-agent-1`). */
export const isBuilderAgent = (agent) => BUILDER_AGENTS.some((type) => new RegExp(`(^|[^a-z])${type}([^a-z]|$)`, 'u').test(String(agent ?? '')));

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

/** Pure: the escalation answers a run logged as `check.accepted` events: which issue, page or job, which check, why. */
export function acceptedChecks(events) {
  return events
    .filter((event) => event.type === 'check.accepted' && event.check && (event.issue || event.page || event.job))
    .map((event) => ({ target: event.issue ?? event.page ?? event.job, check: event.check, reason: event.reason ?? 'accepted at the escalation' }));
}

/** Pure: the newest fix report of each job (`jobs/<job>/fixes-<n>.md`), from the run folder's file list. */
export function latestFixesOf(jobFiles) {
  const latest = new Map();
  for (const { job, file } of jobFiles) {
    const match = /^fixes-(\d+)\.md$/u.exec(file);
    if (match && Number(match[1]) > (latest.get(job) ?? 0)) latest.set(job, Number(match[1]));
  }
  return [...latest].map(([job, attempt]) => ({ job, attempt }));
}

// The statuses that close an issue's retest: proven fixed, a platform limit the device confirmed, or the
// person's accept at the escalation. "still open", "regressed" and "not retested" mean the job is not done.
export const RETEST_DONE = Object.freeze(['verified', 'platform-limit-confirmed', 'accepted']);
// Owners no job of the run fixes: the platform queue, a person, nothing.
const NOT_FIXED_HERE = new Set(['platform', 'person', 'none']);

/** Pure: the page ids a design store has a measurable spec for (rows a newer design version replaced are left out). */
export function designedPagesOf(indexes) {
  const pageIds = new Set();
  for (const index of indexes) {
    for (const screen of Object.values(index?.screens ?? {})) {
      if (screen.pageId && screen.spec && !/superseded by/iu.test(screen.notes ?? '')) pageIds.add(screen.pageId);
    }
  }
  return pageIds;
}

/**
 * Pure: the issues the run must retest. Every issue `loops issues split` gave a job (`jobIssueLogs`, the
 * parsed `jobs/issues-<job>.md`), except those no job of this run fixes, and every reproduced issue
 * (`reproIds`, one `repro/<issue id>/` folder each): the chat-reported bug skips split.
 */
export function issuesToRetestOf({ jobIssueLogs, reproIds }) {
  const wanted = new Map();
  for (const { job, rows } of jobIssueLogs) {
    for (const row of rows) {
      if (!row.cells.id || NOT_FIXED_HERE.has(ownerOf(row).kind) || wanted.has(row.cells.id)) continue;
      // A sweep's match parked with its reason is not fixed here, so nothing retests it.
      if (/^parked\b/iu.test(String(row.cells.status ?? '').trim())) continue;
      wanted.set(row.cells.id, { id: row.cells.id, from: `job ${job}`, kind: 'retest' });
    }
  }
  for (const id of reproIds) if (!wanted.has(id)) wanted.set(id, { id, from: 'reproduced', kind: 'replay' });
  // A reproduced issue split into a job is still retested by replaying its steps.
  for (const id of reproIds) wanted.get(id).kind = 'replay';
  return [...wanted.values()];
}

/**
 * Pure: each issue's newest retest or replay result, from the parsed `issues/retest-<job>-<n>.md` files
 * (`retestLogs`: { file, attempt, rows }). The highest attempt wins; within it, a row that is not done
 * wins over one that is, so a shared module retested on several pages passes only when every page did.
 */
export function newestRetestsOf(retestLogs) {
  const newest = new Map();
  for (const { file, attempt, rows } of retestLogs) {
    for (const row of rows) {
      const id = row.cells.id;
      if (!id) continue;
      const status = String(row.cells.status ?? '').trim().toLowerCase();
      const done = RETEST_DONE.some((final) => status.startsWith(final));
      const before = newest.get(id);
      if (!before || attempt > before.attempt || (attempt === before.attempt && before.done && !done)) newest.set(id, { status, done, file, attempt });
    }
  }
  return newest;
}

/**
 * Pure: per issue, the attempt whose fix passed: the first `verified` retest after its newest failing one
 * (the parsed `issues/retest-<job>-<n>.md` files). A later retest that verifies it again moves nothing; a
 * regression and a new fix move it, so a sweep written before that fix no longer counts.
 */
export function fixAttemptsOf(retestLogs) {
  const byIssue = new Map();
  for (const { attempt, rows } of retestLogs) {
    for (const row of rows) {
      const id = row.cells.id;
      if (!id) continue;
      const status = String(row.cells.status ?? '').trim().toLowerCase();
      const attempts = byIssue.get(id) ?? new Map();
      const before = attempts.get(attempt);
      // Within one attempt a row that is not done wins, as in newestRetestsOf.
      const done = RETEST_DONE.some((final) => status.startsWith(final));
      if (!before || (before.done && !done)) attempts.set(attempt, { done, verified: status.startsWith('verified') });
      byIssue.set(id, attempts);
    }
  }
  const fixed = new Map();
  for (const [id, attempts] of byIssue) {
    const ordered = [...attempts].sort(([left], [right]) => left - right);
    const lastFailing = ordered.filter(([, result]) => !result.done).at(-1)?.[0] ?? -Infinity;
    const passing = ordered.find(([attempt, result]) => attempt > lastFailing && result.verified);
    if (passing) fixed.set(id, passing[0]);
  }
  return fixed;
}

// What the orchestrator does about a job still open on the board. A `left` job that already has an agent or waits
// on an answer is waited for; only one `loops board` would start (isStartable) is a reason to start the next batch.
const OPEN_JOB_STEPS = [
  { column: 'in retest', holds: () => true, step: 'Wait for its retest' },
  { column: 'left', holds: isStartable, step: 'Start the next batch' },
  { column: 'left', holds: (job) => !isStartable(job), step: 'Wait for each to finish' },
];

/** Pure: true when the run log holds a dispatch to a builder agent. */
const builderDispatched = (events) => events.some((event) => event.type === 'dispatch' && isBuilderAgent(event.agent));
/** Pure: true when a builder ran: a logged dispatch to a builder agent, or a plan task that is done. */
export const builderRanIn = ({ events = [], plans = [] }) => builderDispatched(events)
  || plans.some((plan) => (plan.tasks ?? []).some((task) => task.status === 'done'));

/**
 * What `loops board` counts, from the same records the finish gate reads: a build run's plan tasks (read live
 * through `plan get`), every other run's board.json jobs; whether a builder ran, so an empty count says so; and a
 * build run's device checks still queued or running, which are not plan tasks, so Next: waits for them.
 */
export function liveSourceOf({ run, solution, session, home }) {
  const board = readJson(path.join(run.dir, 'board.json'));
  if (!board) throw missing(`no board.json in ${run.dir}: the run never started (loops run start)`);
  const build = board.goal === 'build';
  const plans = build ? (board.plans ?? []).map((planId) => readPlan(planId, { solution, session })) : [];
  const events = fs.existsSync(logFile(run)) ? readEvents(run) : [];
  const openChecks = build ? readRequests(run.dir, { home, session }).filter((request) => ['queued', 'running'].includes(request.status)).length : 0;
  return { jobs: countedJobsOf({ board, plans }), builderRan: builderRanIn({ events, plans }), openChecks };
}

/** Pure: one problem per kind of job still open on the board; a run goes on until every job is done or parked. */
export function unfinishedJobsOf(jobs = []) {
  return OPEN_JOB_STEPS.map(({ column, holds, step }) => ({ column, step, names: jobs.filter((job) => liveColumnOf(job) === column && holds(job)).map((job) => job.job) }))
    .filter(({ names }) => names.length)
    .map(({ column, step, names }) => `${plural(names.length, 'job')} still ${column} on the board: ${names.join(', ')}. ${step}; a run ends when every job is done or parked.`);
}

/** Pure: a request's identity across retries: the same check of the same page on the same issues, steps or side. */
const requestKey = (request) => [request.verifyKind, request.page?.id ?? '', request.issues ?? request.steps ?? request.side ?? request.pass ?? ''].join('|');

/**
 * Pure: what stops this run from finishing. `plans` are the run's plan reads ({ id, tasks }), `requests`
 * the device queue's requests of the run, `fixReports` the newest fix report per job, `designedPages` the
 * page ids with a design spec, `issuesToRetest` and `retests` from the issue lists and retest files,
 * `hasFile(rel)` and `hasDir(abs)` whether the run folder holds a file and a check's result folder exists,
 * `issuesOf(request)` the issue rows a done check wrote in its result folder, `sweeps` the run's parsed
 * sweep files and `fixAttempts` the attempt whose fix passed per issue (a fix run only).
 */
export function finishProblems({ board, plans, requests, events, fixReports, designedPages = new Set(), issuesToRetest = [], retests = new Map(), hasFile, hasDir, issuesOf = () => [], sweeps = [], fixAttempts = new Map(), jobs = null }) {
  const problems = [];
  const notChecked = [];
  const accepted = acceptedChecks(events);
  // A check the person accepted at the escalation goes to "Not checked:"; any other gap refuses the finish.
  const settle = (target, check, problem) => {
    const answer = accepted.find((item) => item.check === check && (item.target === target.id || sameName(item.target, target.name)));
    if (answer) notChecked.push(`${target.name}: ${check} (${answer.reason})`);
    else problems.push(problem);
  };

  if (!GATED_GOALS.includes(board.goal)) {
    return { problems, notChecked: accepted.map((item) => `${item.target}: ${item.check} (${item.reason})`), pages: [], fixJobs: [], issues: 0, sweep: [] };
  }
  // `jobs`: what the live count counted (a build run's plan tasks); else the board's own jobs.
  const counted = jobs ?? board.jobs ?? [];
  problems.push(...unfinishedJobsOf(counted));
  if (!counted.length && builderRanIn({ events, plans })) {
    problems.push(`A builder ran but the board counts no job, so the live count and this gate had nothing to check. ${board.goal === 'build' ? 'Name the plan the run ran: loops run plan --run <R> --plan <planId>.' : 'Record each job: loops run job-state --run <R> --job <job> --step <text> --state <state>.'}`);
  }

  const builderRan = builderDispatched(events);
  if (board.goal === 'build' && !plans.length) {
    problems.push('No plan: a build run names the plan it ran in board.json "plans" (set it when the plan is approved).');
  } else if (!plans.length && !builderRan) {
    problems.push('No plan and no builder ran: nothing was fixed, so the run cannot say done. Log each builder dispatch (loops log append, type "dispatch").');
  }

  // A. Every built page: its page-review, the platform's browser checks, and a visual check when the
  // design store has a spec for it or one was queued.
  const tasks = plans.flatMap((plan) => plan.tasks ?? []);
  const pages = builtPagesOf(tasks);
  const checks = PAGE_CHECKS[board.platform] ?? PAGE_CHECKS.MOBILE;
  const platformFlag = board.platform === 'WEB' ? ' --platform web' : '';
  const pageChecksAsked = new Set();
  if (board.kind === 'code' && tasks.some((task) => task.kind === 'code-app')) {
    notChecked.push('code app pages: page-review and the per-page browser checks are not gated for code apps yet');
  }
  for (const page of pages) {
    if (!page.id) {
      problems.push(`${page.name}: its page-layout task reported no page id, so no check can be matched to it. Read the task back and record the id.`);
      continue;
    }
    if (!pageReviewed(page, tasks)) settle(page, 'page-review', `${page.name} (${page.id}): no done page-review task in the plan. Add one (plan revise) and run it.`);
    const ofPage = requests.filter((request) => request.page?.id === page.id);
    const visualWanted = designedPages.has(page.id) || ofPage.some((request) => request.verifyKind === 'visual-check');
    for (const check of visualWanted ? [...checks, 'visual-check'] : checks) {
      pageChecksAsked.add(`${page.id}|${check}`);
      // The newest done run of the check counts: its request ids start with the time they were queued.
      const result = ofPage.filter((request) => request.verifyKind === check && request.status === 'done' && request.result?.dir && hasDir(request.result.dir))
        .sort((left, right) => String(left.id).localeCompare(String(right.id))).at(-1);
      if (!result) {
        const waiting = ofPage.find((request) => request.verifyKind === check);
        const how = waiting ? `request ${waiting.id} is ${waiting.status}` : `queue it: loops queue add --kind ${check}${platformFlag} --page ${page.id}`;
        settle(page, check, `${page.name} (${page.id}): no ${check} result (${how}).`);
        continue;
      }
      // A check that ran is not a check that passed: every issue it found is closed by a retest, or the person accepted it.
      for (const row of issuesOf(result)) {
        const id = row.cells.id;
        const status = String(row.cells.status ?? '').trim().toLowerCase();
        if (!id) continue;
        if (status.startsWith('accepted')) notChecked.push(`issue ${id}: accepted as is (${check} on ${page.name})`);
        if (RETEST_DONE.some((final) => status.startsWith(final))) continue;
        const retest = retests.get(id);
        if (retest?.done) {
          if (retest.status.startsWith('accepted')) notChecked.push(`issue ${id}: accepted as is (${retest.file})`);
          continue;
        }
        settle({ id, name: id }, check, `${page.name} (${page.id}): the ${check} check found ${id} (${row.cells.severity ?? 'issue'}, ${retest?.status ?? status}) and no retest closed it. Fix it and retest, or escalate (an accept logs issue ${id} with check ${check}).`);
      }
    }
  }

  // B. Every request the run queued ends: done, or tried again until one is. A capture only shoots the
  // sheets, so a failed one is named by `loops shots compose`, not refused here.
  const requestGroups = new Map();
  for (const request of requests) {
    if (pageChecksAsked.has(`${request.page?.id}|${request.verifyKind}`)) continue;
    const key = requestKey(request);
    requestGroups.set(key, [...(requestGroups.get(key) ?? []), request]);
  }
  for (const group of requestGroups.values()) {
    const [{ verifyKind: kind, page }] = group;
    const target = { id: page?.id, name: page?.name ?? page?.id ?? 'a page' };
    const waiting = group.find((request) => ['queued', 'running'].includes(request.status));
    if (waiting) {
      settle(target, kind, `request ${waiting.id} (${kind} on ${target.name}) is still ${waiting.status}: wait for it before finishing.`);
    } else if (kind !== 'capture' && !group.some((request) => request.status === 'done')) {
      const last = group.at(-1);
      settle(target, kind, `request ${last.id} (${kind} on ${target.name}) ${last.status}${last.failure?.reason ? `: ${last.failure.reason}` : ''}. Queue it again, or escalate.`);
    }
  }

  // C. Every issue a job fixed, and every reproduced one, has a retest or replay that closed it.
  for (const issue of issuesToRetest) {
    const result = retests.get(issue.id);
    if (!result) {
      settle({ name: issue.id }, issue.kind, `issue ${issue.id} (${issue.from}): no ${issue.kind} result in issues/retest-*.md. Queue a ${issue.kind} of it.`);
    } else if (result.status.startsWith('accepted')) {
      notChecked.push(`issue ${issue.id}: accepted as is (${result.file})`);
    } else if (!result.done) {
      settle({ name: issue.id }, issue.kind, `issue ${issue.id} (${issue.from}): its newest result is "${result.status}" (${result.file}). Fix it again, or escalate.`);
    }
  }

  for (const { job, attempt } of fixReports) {
    const retest = `issues/retest-${job}-${attempt}.md`;
    if (!hasFile(retest)) settle({ name: job }, 'retest', `job ${job}: fixes-${attempt}.md has no ${retest}. Queue a retest of its issues.`);
  }

  // D. A fix run: every issue whose fix passed was swept for the same fault elsewhere, and every match
  // the sweep found was retested or parked with a reason.
  let sweep = [];
  if (board.goal === 'fix') {
    const passed = issuesToRetest.filter((issue) => retests.get(issue.id)?.status.startsWith('verified'))
      .map((issue) => ({ ...issue, fixAttempt: fixAttempts.get(issue.id) ?? null }));
    const owed = sweepProblems({ passed, sweeps, retests, reported: new Set(issuesToRetest.map((issue) => issue.id)) });
    for (const problem of owed.problems) settle(problem.target, problem.check, problem.text);
    notChecked.push(...owed.notChecked);
    sweep = sweepSummary(owed);
  }
  return { problems, notChecked, pages, fixJobs: fixReports.map((report) => report.job), issues: issuesToRetest.length, sweep };
}

function jobFilesOf(runDir) {
  const base = path.join(runDir, 'jobs');
  let jobs = [];
  try { jobs = fs.readdirSync(base, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name); } catch { return []; }
  return jobs.flatMap((job) => fs.readdirSync(path.join(base, job)).map((file) => ({ job, file })));
}

const parsedFile = (file) => parseIssues(fs.readFileSync(file, 'utf8'), file);
const foldersIn = (dir) => {
  try { return fs.readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort(); } catch { return []; }
};

/** The issue lists `loops issues split` wrote (jobs/jobs.json and each job's issues file). */
function jobIssueLogsOf(runDir) {
  const split = readJson(path.join(runDir, 'jobs', 'jobs.json'));
  return (split?.jobs ?? []).filter((job) => job.file && fs.existsSync(path.join(runDir, 'jobs', job.file)))
    .map((job) => ({ job: job.name, rows: parsedFile(path.join(runDir, 'jobs', job.file)).rows }));
}

/** Every `issues/retest-<job>-<n>.md` (a retest and a replay write the same file), parsed, with its attempt. */
function retestLogsOf(runDir) {
  const dir = path.join(runDir, 'issues');
  let files = [];
  try { files = fs.readdirSync(dir); } catch { return []; }
  return files.map((file) => ({ file, match: /^retest-.+-(\d+)\.md$/u.exec(file) })).filter((item) => item.match)
    .map(({ file, match }) => ({ file: `issues/${file}`, attempt: Number(match[1]), rows: parsedFile(path.join(dir, file)).rows }));
}

/** The issue rows a done check wrote in its result folder (`issues.md`, the same table every check writes). */
function checkIssuesOf(request) {
  const file = path.join(request.result.dir, 'issues.md');
  return fs.existsSync(file) ? parsedFile(file).rows : [];
}

/** The design store of every app in the solution (`design/<app-id>/design.md`); an unreadable one is skipped. */
function designIndexesOf(solution) {
  return foldersIn(path.join(solution, 'design')).map((appId) => {
    try { return readIndex(path.join(solution, 'design', appId)); } catch { return null; }
  }).filter(Boolean);
}

function readPlan(planId, { solution, session }) {
  const result = ua(['plan', 'get', planId], { cwd: solution, session });
  if (result.status !== 0 || result.json?.error) throw cliFailure(result, `plan get ${planId}`);
  return { id: planId, tasks: result.json?.tasks ?? [] };
}

function readRequests(runDir, { home, session }) {
  const result = devicePool(queueListArgs({}, { runDir }), { home, session });
  if (result.status !== 0) throw failed(`queue list failed: ${blockError(result)}`);
  // An answer that does not parse is never "no requests": the gate would then report every check as
  // missing (a cut-off answer did exactly that), or, with nothing built, pass a run it never read.
  if (!Array.isArray(result.json) && !Array.isArray(result.json?.requests)) {
    throw failed(`could not read the device queue: queue list answered ${String(result.stdout ?? '').length} characters that are not one JSON answer. Run loops queue status --run ${runDir} to read it again; the same error there means the device-pool CLI's answer is cut off.`);
  }
  return requestsOf(result.json);
}

/** `loops run finish`: refuses (exit 1) with what is missing, or marks the board finished. */
export function finishRun({ run, solution, home, session }) {
  const boardFile = path.join(run.dir, 'board.json');
  const board = readJson(boardFile);
  if (!board) throw missing(`no board.json in ${run.dir}: the run never started (loops run start)`);
  const events = fs.existsSync(logFile(run)) ? readEvents(run) : [];
  // A front door run handed to another loop built nothing itself: that loop opens its own run and finish gate.
  const handedOff = Boolean(readJson(path.join(run.dir, 'handoff.json'))?.loop);
  const engineRun = !handedOff && isEngineScope(readJson(path.join(run.dir, 'scope.json')));
  const gated = GATED_GOALS.includes(board.goal) && !handedOff && !engineRun;
  const plans = gated ? (board.plans ?? []).map((planId) => readPlan(planId, { solution, session })) : [];
  // The closing summary's count, from what `loops board` counts (countedJobsOf); an unknown state stops here.
  const jobs = countedJobsOf({ board, plans });
  const count = liveCountOf(jobs);
  const requests = gated ? readRequests(run.dir, { home, session }) : [];
  const sweeps = gated && board.goal === 'fix' ? readSweeps(run.dir) : [];
  // A parked match's copied steps (repro/<match id>/) owe no replay: nothing fixed it.
  const parked = parkedIdsOf(sweeps);
  const reproIds = gated ? foldersIn(path.join(run.dir, 'repro')).filter((id) => !parked.has(id)) : [];
  const retestLogs = gated ? retestLogsOf(run.dir) : [];
  const result = handedOff ? { problems: [], notChecked: [], pages: [], fixJobs: [], issues: 0, sweep: [] }
    : engineRun ? { problems: buildRunFinishProblems(run.dir, { plans: board.plans ?? [], readPlanOf: (planId) => readPlan(planId, { solution, session }) }), notChecked: [], pages: [], fixJobs: [], issues: 0, sweep: [] } : finishProblems({
    board, plans, requests, events,
    fixReports: gated ? latestFixesOf(jobFilesOf(run.dir)) : [],
    designedPages: gated ? designedPagesOf(designIndexesOf(solution)) : new Set(),
    issuesToRetest: gated ? issuesToRetestOf({ jobIssueLogs: jobIssueLogsOf(run.dir), reproIds }) : [],
    retests: newestRetestsOf(retestLogs),
    hasFile: (relative) => fs.existsSync(path.join(run.dir, relative)),
    hasDir: (dir) => fs.existsSync(dir),
    issuesOf: checkIssuesOf,
    sweeps,
    fixAttempts: fixAttemptsOf(retestLogs),
    jobs,
  });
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

/**
 * `loops sweep check --run <dir> --passed <ids|none>`: the sweep half of the gate for a run with no board
 * (the automation fix loop). `passed` names the issues whose fix passed; each needs a sweep that names
 * it, and every match in `issues/sweep-*.md` a retest that verified it (`issues/retest-*.md`) or a park
 * with a reason.
 */
export function checkSweep({ run, passed = [] }) {
  if (!fs.existsSync(run.dir)) throw missing(`no run folder ${run.dir}`);
  const owed = sweepProblems({ passed: passed.map((id) => ({ id, from: 'passed' })), sweeps: readSweeps(run.dir), retests: newestRetestsOf(retestLogsOf(run.dir)) });
  const summary = sweepSummary(owed);
  const data = { ok: !owed.problems.length, problems: owed.problems.map((problem) => problem.text), notChecked: owed.notChecked, swept: owed.swept, matches: owed.matches };
  const notChecked = owed.notChecked.length ? `\nNot checked:\n${owed.notChecked.map((line) => `- ${line}`).join('\n')}` : '';
  if (!data.ok) {
    return { data, exit: EXIT.FAIL, text: `The sweep of ${run.id} is not done: ${plural(data.problems.length, 'problem')}.\n${data.problems.map((line) => `- ${line}`).join('\n')}${notChecked}` };
  }
  return { data, text: `${summary.length ? summary.join('\n') : 'Same bug elsewhere: nothing to sweep.'}${notChecked}` };
}
