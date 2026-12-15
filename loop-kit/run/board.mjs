// loop-kit's copy of skills/native-loops/loop-orchestrator/scripts/lib/board.mjs. The twin test keeps both the same until every caller uses this one.
// The orchestrator board, from <run>/board.json (formats.md "Board"):
//   { goal, platform, scope, publish, platformQueue, limits, finished,
//     jobs: [{ job, pages, issuesOpen, state, agent, attempt, since, lastFile, requestIds }] }
// written as board.md, and with --html as a self-contained board.html. Deterministic.
// `loops board` also prints the live count: every job in one of four columns, the stages that started
// or stopped since the last count, a time-left line on a long run, and what the orchestrator does next.
import fs from 'node:fs';
import path from 'node:path';
import { nowMs } from './exec.mjs';
import { failed, missing, plural } from './output.mjs';
import { readJson, writeText } from './paths.mjs';
import { appendEvent, logFile, readEvents } from './run-log.mjs';

export const STATES = ['waiting', 'auditing', 'reproducing', 'building', 'queued for test', 'testing', 'reopened', 'platform', 'deploying', 'publish approval', 'object approval', 'passed', 'accepted', 'escalated'];
const COLUMNS = [['job', 'job'], ['pages', 'pages'], ['issuesOpen', 'issues open'], ['state', 'state'], ['agent', 'agent'], ['attempt', 'attempt'], ['since', 'since'], ['lastFile', 'last file']];

const cell = (value) => (Array.isArray(value) ? value.join(', ') : value ?? '—');
const escapeMd = (value) => String(cell(value)).replace(/\|/gu, '\\|').replace(/\n/gu, ' ');
const escapeHtml = (value) => String(cell(value)).replace(/[&<>"']/gu, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

// The live count's column for every job state. `accepted` is done: the person closed it, and the finish
// gate lists it under Not checked. `parked` waits on someone outside the run (the person after an
// escalation, the platform team). An approval state is `left`: the loop asks and goes on.
export const LIVE_COLUMN_OF_STATE = Object.freeze({
  passed: 'done', accepted: 'done',
  'queued for test': 'in retest', testing: 'in retest',
  escalated: 'parked', platform: 'parked',
  waiting: 'left', auditing: 'left', reproducing: 'left', building: 'left', reopened: 'left', deploying: 'left', 'publish approval': 'left', 'object approval': 'left',
});
export const LIVE_COLUMNS = Object.freeze(['done', 'in retest', 'parked', 'left']);
// The `left` states the orchestrator dispatches next; the other `left` jobs already have an agent or wait on an answer.
export const STARTABLE = Object.freeze(new Set(['waiting', 'reopened']));
/** A job the next batch can start: a startable state, and (a plan task) no task it depends on still open. */
export const isStartable = (job) => STARTABLE.has(job.state) && !job.blocked;

// A build run's jobs are its plan's tasks, a record the model does not edit by hand. Each task status takes the
// board state that puts it in the right live column. `skipped` is parked: the person declined it, or a failed task
// it depends on holds it, and nothing runs it until the plan is revised. `failed` is reopened: the loop retries it.
export const BOARD_STATE_OF_TASK_STATUS = Object.freeze({ done: 'passed', running: 'building', pending: 'waiting', failed: 'reopened', skipped: 'escalated' });

/** Pure: a build run's plan tasks as board jobs. A task status the plan does not use fails, naming the task. */
export function planJobsOf(plans = []) {
  const jobs = [];
  for (const plan of plans) {
    const tasks = plan.tasks ?? [];
    const done = new Set(tasks.filter((task) => task.status === 'done').map((task) => task.id));
    for (const task of tasks) {
      const state = BOARD_STATE_OF_TASK_STATUS[task.status];
      if (!state) throw failed(`plan ${plan.id}: task ${task.id} has status ${JSON.stringify(task.status ?? null)}, which the live count does not know. Known: ${Object.keys(BOARD_STATE_OF_TASK_STATUS).join(', ')}.`);
      const blocked = task.status === 'pending' && (task.dependsOn ?? []).some((id) => !done.has(id));
      jobs.push({ job: task.title ?? task.id, state, ...(blocked ? { blocked } : {}) });
    }
  }
  return jobs;
}

/** Pure: the jobs the live count counts. A build run counts its plans' tasks; every other run its board.json jobs (`job-state --state`). */
export const countedJobsOf = ({ board, plans = [] }) => (board.goal === 'build' ? planJobsOf(plans) : board.jobs ?? []);
// A run this old gets a time-left line.
const LONG_RUN_MINUTES = 30;

/** The live column of one job. A state the board does not know fails, naming the job: it is never counted as something else. */
export function liveColumnOf(job) {
  const column = LIVE_COLUMN_OF_STATE[job?.state];
  if (!column) throw failed(`board.json: job "${job?.job ?? '(no name)'}" has state ${JSON.stringify(job?.state ?? null)}, which is not a board state. Use one of: ${STATES.join(', ')}.`);
  return column;
}

/** Pure: the jobs per live column, `{ done, 'in retest', parked, left, total, jobs: { <column>: [job names] } }`. Throws on an unknown state. */
export function liveCountOf(jobs = []) {
  const count = { ...Object.fromEntries(LIVE_COLUMNS.map((column) => [column, 0])), total: jobs.length, jobs: Object.fromEntries(LIVE_COLUMNS.map((column) => [column, []])) };
  for (const job of jobs) {
    const column = liveColumnOf(job);
    count[column] += 1;
    count.jobs[column].push(job.job);
  }
  return count;
}

// The line above the table wherever a command prints it (`loops board`, `job-state --state`, the closing summary):
// a live run summed it up in its own words instead, so the output says how it goes into chat.
export const LIVE_COUNT_HEADER = 'Live count (put it in chat as printed):';
/** The count as a one-row Markdown table under LIVE_COUNT_HEADER, the same in chat and in the closing summary. */
export const liveCountTable = (count) => [LIVE_COUNT_HEADER, `| ${LIVE_COLUMNS.join(' | ')} |`, `|${LIVE_COLUMNS.map(() => '---').join('|')}|`, `| ${LIVE_COLUMNS.map((column) => count[column]).join(' | ')} |`].join('\n');

export function boardCounts(jobs) {
  const byState = {};
  for (const job of jobs) {
    liveColumnOf(job); // fails on a state the board does not know, so board.md never shows one
    byState[job.state] = (byState[job.state] ?? 0) + 1;
  }
  const open = jobs.reduce((sum, job) => sum + (Number(job.issuesOpen) || 0), 0);
  return { jobs: jobs.length, issuesOpen: open, byState };
}

export function renderBoardMarkdown(board, runId) {
  const jobs = board.jobs ?? [];
  const counts = boardCounts(jobs);
  const lines = [`# Board — ${runId}${board.goal ? ` (${board.goal})` : ''}`, ''];
  lines.push(`- Jobs: ${counts.jobs} · issues open: ${counts.issuesOpen} · ${Object.entries(counts.byState).sort().map(([state, count]) => `${state} ${count}`).join(' · ') || 'none'}`);
  if (board.publish) lines.push(`- Publish: ${board.publish}`);
  if (board.platformQueue != null) lines.push(`- Platform queue: ${board.platformQueue}`);
  lines.push('', `| ${COLUMNS.map(([, title]) => title).join(' | ')} |`, `|${COLUMNS.map(() => '---').join('|')}|`);
  for (const job of jobs) lines.push(`| ${COLUMNS.map(([key]) => escapeMd(job[key])).join(' | ')} |`);
  return `${lines.join('\n')}\n`;
}

export function renderBoardHtml(board, runId) {
  const jobs = board.jobs ?? [];
  const counts = boardCounts(jobs);
  const head = COLUMNS.map(([, title]) => `<th>${escapeHtml(title)}</th>`).join('');
  const body = jobs.map((job) => `<tr>${COLUMNS.map(([key]) => `<td${key === 'state' ? ` data-state="${escapeHtml(job.state)}"` : ''}>${escapeHtml(job[key])}</td>`).join('')}</tr>`).join('\n');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Loops board</title>
<style>
:root{color-scheme:light;--page:#f9f9f7;--surface:#fcfcfb;--ink:#0b0b0b;--ink-2:#52514e;--muted:#898781;--line:#e1e0d9;--good:#0ca30c;--warn:#fab219;--bad:#d03b3b}
@media (prefers-color-scheme:dark){:root:where(:not([data-theme="light"])){color-scheme:dark;--page:#0d0d0d;--surface:#1a1a19;--ink:#fff;--ink-2:#c3c2b7;--line:#2c2c2a}}
:root[data-theme="dark"]{color-scheme:dark;--page:#0d0d0d;--surface:#1a1a19;--ink:#fff;--ink-2:#c3c2b7;--line:#2c2c2a}
body{margin:0;padding:24px 16px;background:var(--page);color:var(--ink);font:14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1100px;margin:0 auto}h1{font-size:20px;margin:0 0 4px}p{color:var(--ink-2);margin:0 0 16px}
.wrap{overflow-x:auto;background:var(--surface);border:1px solid var(--line);border-radius:8px}
table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top}
th{color:var(--muted);font-weight:600;font-size:12px}
td[data-state="passed"],td[data-state="accepted"]{color:var(--good)}td[data-state="reopened"],td[data-state="escalated"]{color:var(--bad)}
</style></head><body><main>
<h1>Board — ${escapeHtml(runId)}${board.goal ? ` (${escapeHtml(board.goal)})` : ''}</h1>
<p>${counts.jobs} jobs · ${counts.issuesOpen} issues open · ${Object.entries(counts.byState).sort().map(([state, count]) => `${escapeHtml(state)} ${count}`).join(' · ')}${board.publish ? ` · publish: ${escapeHtml(board.publish)}` : ''}</p>
<div class="wrap"><table><thead><tr>${head}</tr></thead><tbody>
${body}
</tbody></table></div></main></body></html>
`;
}

/** board.md (and board.html) from board.json; `jobs` replaces its jobs when the count reads them elsewhere (a build run's plan tasks). */
export function renderBoard({ run, html = false, jobs = null }) {
  const file = path.join(run.dir, 'board.json');
  if (!fs.existsSync(file)) throw missing(`no board.json in ${run.dir} (loops run start writes it)`);
  const stored = readJson(file);
  if (!stored || !Array.isArray(stored.jobs)) throw missing(`${file} has no jobs[]`);
  const board = jobs ? { ...stored, jobs } : stored;
  const markdown = renderBoardMarkdown(board, run.id);
  writeText(path.join(run.dir, 'board.md'), markdown);
  const out = { markdown: path.join(run.dir, 'board.md') };
  if (html) {
    out.html = path.join(run.dir, 'board.html');
    writeText(out.html, renderBoardHtml(board, run.id));
  }
  const counts = boardCounts(board.jobs);
  return { data: { ...out, counts }, text: html ? `Board: ${out.html}\n${plural(counts.jobs, 'job')}, ${plural(counts.issuesOpen, 'issue')} open.` : markdown.trimEnd() };
}

const stageLine = (event) => `- ${event.type === 'stage.start' ? 'started' : 'stopped'}: ${event.stage ?? 'a stage'}${event.job ? ` · ${event.job}` : ''}${event.attempt ? ` (attempt ${event.attempt})` : ''}${event.outcome ? ` — ${event.outcome}` : ''}`;

/** Pure: the stage lines since the last `board.count` event, in the order they were logged. */
export function stageLinesSinceLastCount(events) {
  const lastCount = events.findLastIndex((event) => event.type === 'board.count');
  return events.slice(lastCount + 1).filter((event) => event.type === 'stage.start' || event.type === 'stage.end').map(stageLine);
}

/** Pure: the time-left line of a run older than LONG_RUN_MINUTES, at the pace of the jobs done so far; null otherwise. */
export function timeLeftLine(count, startedAt, now) {
  const minutes = Math.floor((now - Date.parse(startedAt ?? '')) / 60_000);
  const open = count['in retest'] + count.left;
  if (!Number.isFinite(minutes) || minutes < LONG_RUN_MINUTES || !open) return null;
  if (!count.done) return `Time left: unknown until the first job is done (${minutes} min so far).`;
  return `Time left: about ${Math.ceil((minutes / count.done) * open)} min at this pace (${count.done} of ${count.total} jobs done in ${minutes} min).`;
}

/** Pure: what the orchestrator does after this count. A list run goes on with no question. */
export function nextLine(count, jobs, { goal = null, builderRan = false, openChecks = 0 } = {}) {
  if (!count.total && builderRan) {
    return `Next: a builder ran but the board counts no job. ${goal === 'build' ? 'Name the run\'s plan: loops run plan --run <R> --plan <planId>.' : 'Record each job: loops run job-state --run <R> --job <job> --step <text> --state <state>.'}`;
  }
  const startable = jobs.filter(isStartable).map((job) => job.job);
  if (startable.length) return `Next: start the next batch (${startable.length} ready: ${startable.join(', ')}), up to the run's agents. Do not ask whether to go on.`;
  if (count['in retest'] || count.left) return `Next: wait for the ${plural(count['in retest'] + count.left, 'job')} under way, then count again.`;
  // A build run's device checks are not plan tasks: every task can be done while its checks still run.
  if (count.total && openChecks) return `Next: wait for the ${plural(openChecks, 'check')} still queued or running, then count again.`;
  if (count.total) return 'Next: every job is done or parked: loops run finish.';
  return 'Next: no jobs on the board yet.';
}

/** Logs a `board.count` event when the count differs from the last one logged (a job moved column). Returns whether it logged. */
export function logCountIfMoved({ run, count, events, home }) {
  const columns = Object.fromEntries(LIVE_COLUMNS.map((column) => [column, count[column]]));
  const lastCount = events.findLast((event) => event.type === 'board.count');
  const moved = !lastCount || LIVE_COLUMNS.some((column) => lastCount[column] !== columns[column]);
  if (moved) appendEvent(run, { type: 'board.count', ...columns }, { home });
  return moved;
}

/**
 * `loops board`: renders board.md (and board.html), then prints the live count for the chat. The orchestrator
 * runs it after every event, so a `board.count` event is logged only when a job moved column: until then the
 * stage lines keep adding up, and the next real count prints them all.
 */
export function liveBoard({ run, html = false, home, jobs: counted = null, builderRan = false, openChecks = 0 }) {
  const board = readJson(path.join(run.dir, 'board.json'));
  const jobs = counted ?? board?.jobs;
  const rendered = renderBoard({ run, html, jobs });
  const count = liveCountOf(jobs);
  // A board.json written before its run log has no stages and no start time yet.
  const events = fs.existsSync(logFile(run)) ? readEvents(run) : [];
  const startedAt = events.find((event) => event.type === 'run.start')?.ts;
  // The Live count block comes last, so a caller that keeps only the tail of the output still has it.
  const lines = [...stageLinesSinceLastCount(events), timeLeftLine(count, startedAt, nowMs()), nextLine(count, jobs, { goal: board.goal, builderRan, openChecks }), liveCountTable(count)].filter(Boolean);
  const moved = logCountIfMoved({ run, count, events, home });
  return { data: { ...rendered.data, live: count, logged: moved }, text: lines.join('\n') };
}
