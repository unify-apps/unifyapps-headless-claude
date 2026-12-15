// loop-kit's copy of skills/native-loops/loop-orchestrator/scripts/lib/sweep.mjs. The twin test keeps both the same until every caller uses this one.
// The same-bug sweep (references/stages/sweep.md). When a fix passes, the loop looks for the same
// fault on the solution's other pages, modules and automations and writes `issues/sweep-<job>-<n>.md`:
// a `- Swept for:` header line naming the issues it swept for, then one issue row per match, each row's
// `rule` cell `same as <issue id>`. A match is closed by a retest or replay that verified it, or by its
// own status `parked (<why>)`. People asked for "the same fix on the other tables" by hand in real runs,
// so a script holds the loop to the sweep: the finish gate on an orchestrator run, `loops sweep check`
// on the automation fix loop, which has no board.
import fs from 'node:fs';
import path from 'node:path';
import { lintIssues, parseIssues } from './issues.mjs';

const SWEEP_FILE = /^sweep-.+\.md$/u;
// `sweep-<job>-<n>.md` carries the attempt whose retest passed; the automation fix loop's
// `sweep-<issue>.md` carries none, and its sweep is never judged stale.
const SWEEP_ATTEMPT = /^sweep-.+-(\d+)\.md$/u;
const AFTER_RETEST = /retest-.+-(\d+)\.md/u;
const PARKED_FORM = /^parked\s*\((.*\S.*)\)\s*$/iu;

/** Pure: the issue ids a sweep file's `- Swept for:` line names, however they are separated. */
export function sweptFor(parsed) {
  const line = parsed.header.find((item) => item.key.trim().toLowerCase() === 'swept for');
  return (line?.value ?? '').split(/[,;\s]+/u).map((id) => id.trim()).filter(Boolean);
}

/** Pure: the issue a match repeats, from its `rule` cell (`same as RP1-01`). */
export const sourceOf = (row) => /same as\s+(\S+)/iu.exec(row.cells.rule ?? '')?.[1] ?? null;

/** Pure: the attempt a sweep followed, from its file name, else from its `after issues/retest-…-<n>.md` header. */
function attemptOf(file, parsed) {
  const named = SWEEP_ATTEMPT.exec(path.basename(file));
  if (named) return Number(named[1]);
  const after = parsed.header.find((item) => item.key.trim().toLowerCase() === 'run' && AFTER_RETEST.test(item.value));
  return after ? Number(AFTER_RETEST.exec(after.value)[1]) : null;
}

/**
 * Every `issues/sweep-*.md` of a run folder, parsed: { file (relative to the run), swept, rows, attempt,
 * errors }. `errors` are the file's lint errors: a table the parser cannot read would otherwise hide
 * its matches, so an unreadable sweep is a problem, never an empty one.
 */
export function readSweeps(runDir) {
  const dir = path.join(runDir, 'issues');
  let files = [];
  try { files = fs.readdirSync(dir).filter((file) => SWEEP_FILE.test(file)).sort(); } catch { return []; }
  return files.map((file) => {
    const parsed = parseIssues(fs.readFileSync(path.join(dir, file), 'utf8'), `issues/${file}`);
    const errors = lintIssues([parsed]).problems.filter((problem) => problem.level === 'error');
    return { file: `issues/${file}`, swept: sweptFor(parsed), rows: parsed.rows, attempt: attemptOf(file, parsed), errors };
  });
}

/** Pure: the ids of the matches a sweep parked, which no job retests. */
export const parkedIdsOf = (sweeps) => new Set(sweeps.flatMap((sweep) => sweep.rows)
  .filter((row) => row.cells.id && /^parked\b/iu.test(String(row.cells.status ?? '').trim())).map((row) => row.cells.id));

/**
 * Pure: what the sweep still owes. `passed` are the issues whose fix passed ({ id, from, fixAttempt }),
 * `sweeps` the parsed sweep files, `retests` each issue's newest retest ({ status, done, file }),
 * `reported` the ids the gate's retest check already lists. A sweep counts for an issue only when it
 * followed the fix that passed (`fixAttempt`): one written before a later, different fix swept for the
 * wrong change. A match is never swept again: the sweep that found it already looked at the whole solution.
 * Returns { problems: [{ target, check, text }], notChecked, matches: [{ id, source, result, file }], swept }.
 */
export function sweepProblems({ passed, sweeps, retests, reported = new Set() }) {
  const problems = [];
  const notChecked = [];
  const matches = [];
  const owe = (name, text) => problems.push({ target: { name }, check: 'sweep', text });
  for (const sweep of sweeps) {
    for (const error of sweep.errors ?? []) owe(sweep.file, `${sweep.file}:${error.line}${error.id ? ` ${error.id}` : ''}: ${error.message}. Check it with loops issues lint.`);
  }
  // A row naming itself as its source is no match: it would excuse its own issue from the sweep.
  const matchIds = new Set(sweeps.flatMap((sweep) => sweep.rows).filter((row) => row.cells.id && sourceOf(row) !== row.cells.id).map((row) => row.cells.id));
  const swept = new Set(sweeps.flatMap((sweep) => sweep.swept));

  for (const issue of passed) {
    if (matchIds.has(issue.id)) continue;
    const naming = sweeps.filter((sweep) => sweep.swept.includes(issue.id));
    const current = naming.filter((sweep) => issue.fixAttempt == null || sweep.attempt == null || sweep.attempt >= issue.fixAttempt);
    if (current.length) continue;
    owe(issue.id, naming.length
      ? `issue ${issue.id} (${issue.from}): its sweep (${naming.map((sweep) => sweep.file).join(', ')}) came before the fix that passed, attempt ${issue.fixAttempt}. Sweep again for that change and write issues/sweep-<job>-${issue.fixAttempt}.md.`
      : `issue ${issue.id} (${issue.from}): its fix passed and no sweep names it. Look for the same fault elsewhere (stages/sweep.md) and write an issues/sweep-*.md whose "- Swept for:" line names ${issue.id}.`);
  }

  for (const sweep of sweeps) {
    for (const row of sweep.rows) {
      const id = row.cells.id;
      if (!id) continue;
      const source = sourceOf(row);
      const from = `same as ${source ?? '?'}, ${sweep.file}`;
      const open = (text) => { owe(id, `match ${id} (${from}): ${text}`); matches.push({ id, source, result: 'open', file: sweep.file }); };
      if (source === id) { open('it names itself as its source. A match repeats another issue: write that issue in "same as <issue id>".'); continue; }
      const retest = retests.get(id);
      const status = String(row.cells.status ?? '').trim();
      const parked = PARKED_FORM.exec(status);
      if (retest?.done) {
        matches.push({ id, source, result: retest.status, file: sweep.file });
        if (retest.status.startsWith('accepted') && !reported.has(id)) notChecked.push(`match ${id}: accepted as is (${retest.file})`);
        if (retest.status.startsWith('platform-limit-confirmed')) notChecked.push(`match ${id}: a platform limit, confirmed (${retest.file})`);
      } else if (/^parked\s*$/iu.test(status)) {
        open('parked with no reason. Write why in its status: "parked (<why>)".');
      } else if (/^parked\b/iu.test(status) && !parked) {
        open(`its status "${status}" is not in the form "parked (<why>)". Write the reason in brackets.`);
      } else if (parked && retest) {
        // A match that was fixed and still fails goes to the escalation; a park would hide the failure.
        open(`parked, but its newest retest is "${retest.status}" (${retest.file}). A failing match goes to the escalation; an accept there logs check.accepted with check sweep.`);
      } else if (parked) {
        matches.push({ id, source, result: `parked (${parked[1].trim()})`, file: sweep.file });
        notChecked.push(`match ${id} (${from}): parked (${parked[1].trim()})`);
      } else {
        open(`${retest ? `its newest result is "${retest.status}" (${retest.file})` : 'no retest or replay closed it'}. Fix it on its job and retest it, or park it with a reason ("parked (<why>)").`);
      }
    }
  }
  return { problems, notChecked, matches, swept: swept.size };
}

/** Pure: the closing summary's lines on the sweep, so the person reads every match and what became of it. */
export function sweepSummary({ matches, swept }) {
  if (!swept && !matches.length) return [];
  if (!matches.length) return [`Same bug elsewhere: ${swept} swept, no match.`];
  return [`Same bug elsewhere: ${swept} swept, ${matches.length} ${matches.length === 1 ? 'match' : 'matches'}:`,
    ...matches.map((match) => `- ${match.id} (same as ${match.source ?? '?'}): ${match.result}`)];
}
