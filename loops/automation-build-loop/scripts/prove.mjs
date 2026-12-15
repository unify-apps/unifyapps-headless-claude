#!/usr/bin/env node
// prove: proves each acceptance line of one automation piece with a test run on seed records, 4 lines at a time.
//   node prove.mjs --run <R> --piece <p> [--line <n>] [--json]       every line, or the one named
//   node prove.mjs --run <R> --piece <p> --baseline [--json]         every line on today's version, before the build
//   node prove.mjs --run <R> --piece <p> --best-practice <workflowId> the best-practice report, once every line passed
//   node prove.mjs --run <R> --piece <p> --deployed [--again] [--json]
//                                                                    after the deploy: each line with a "deployed" block,
//                                                                    on the deployed version; --again looks once more for
//                                                                    the run an earlier event started, with no new event
// Each line is R/<p>/accept/<n>/steps.json, written by the prove step. The script seeds its records (names start with
// the line's ZZ_LOOP_ prefix) and writes each one to the run's undo log (R/data/undo-log.jsonl), so the front door's
// cleanup deletes them, all at once, at the end of the run. Every round seeds fresh records under names of its own
// (seedRound), so a line proven again never needs the last round's records gone. It starts a run, waits for it to
// end, reads the records back, and writes result.md and result.json beside each steps.json (baseline.* or
// deployed.*), then the round's proof, R/<p>/proof-<step>.json, from what it read (the step copies the last one to
// R/<p>/proofs/<step>.json once its fix rounds are over). It never deletes and never deploys.
// Exit 0 every line passed, 1 a line failed, 3 a line needs a look, 4 the deployed version could not be proven here
// (no run came in the wait, or a schedule), 2 usage.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { addEntry } from '../../../loop-kit/run/data-undo.mjs';

// A run in one of these is still going: the script waits and asks again.
const RUNNING = new Set(['ACTIVE', 'RUNNING', 'QUEUED', 'PENDING', 'STARTED', 'IN_PROGRESS']);
// A deployed run starts with no status yet (`started: true, status: null`), so no status is still going too.
const going = (run) => run?.status == null || RUNNING.has(run.status);
// For a few seconds after a deployed run starts, inspect answers that the run does not exist yet.
const NOT_INDEXED = /No run with id|not be indexed|can lag/iu;
// A test run of a callable ends in under a second; a schedule's or a loop's can take a while. Past this, the line
// fails as "did not end", so a stuck run never holds the loop.
export const WAIT_MS = 120_000;
const POLL_MS = 5_000;
// A failing check of this impact blocks the deploy; the others go in the summary as warnings.
export const BLOCKING_IMPACT = new Set(['high', 'critical']);
// A record trigger or a schedule polls: the deployed run comes within its interval, so the wait is that and a minute.
export const EVENT_WAIT_MS = 6 * 60_000;
// inspect_workflow_run gives a node's input and output only for the ids it is asked for, at most 10 per read.
export const NODES_PER_READ = 10;

/** Pure: a value with each "{{seed.<i>.<j>.id}}" replaced by the id of seed group i's record j. */
export function fillSeeds(value, seeded) {
  if (typeof value === 'string') {
    return value.replace(/\{\{seed\.(\d+)\.(\d+)\.id\}\}/gu, (whole, group, index) => seeded[Number(group)]?.[Number(index)]?.id ?? whole);
  }
  if (Array.isArray(value)) return value.map((item) => fillSeeds(item, seeded));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, fillSeeds(item, seeded)]));
  return value;
}

/** Pure: every problem with a steps file, so a wrong one is refused before anything is written. */
export function stepsProblems(steps) {
  const problems = [];
  if (!steps?.line) problems.push('"line" is missing: the acceptance line, word for word');
  if (!steps?.automation?.id) problems.push('"automation.id" is missing: the workflowId the test run starts');
  if (!steps?.prefix || !/^ZZ_LOOP_/u.test(steps.prefix)) problems.push('"prefix" must be the piece\'s ZZ_LOOP_ prefix');
  for (const [i, group] of (steps?.seed ?? []).entries()) {
    if (!group.object) problems.push(`seed[${i}].object is missing`);
    for (const [j, record] of (group.records ?? []).entries()) {
      if (!String(record?.name ?? '').startsWith(steps?.prefix ?? '\0')) problems.push(`seed[${i}].records[${j}].name must start with the prefix, so cleanup can find it`);
    }
  }
  if (!steps?.expect) problems.push('"expect" is missing: what the run and the records must show');
  return problems;
}

const sameValue = (want, got) => (typeof want === 'number' ? Math.abs(Number(got) - want) < 1e-9 : String(got) === String(want));

/** Pure: the line's verdict from its run and the records read back. `othersNoted`: a deployed run of a poll or a record
 *  trigger also handles records the line did not seed, so a step that failed there is a note (a finding for the summary),
 *  not this line's failure, when the line's own records came out right. */
export function judge(steps, run, recordsRead, { othersNoted = false } = {}) {
  const expect = steps.expect ?? {};
  const problems = [];
  const notes = [];
  const status = run?.status ?? 'NONE';
  if (run?.runId && going(run)) problems.push(`the run did not end in ${WAIT_MS / 1000} s (still ${status})`);
  else if (status !== (expect.status ?? 'COMPLETED')) problems.push(`the run ended ${status}, not ${expect.status ?? 'COMPLETED'}`);
  for (const node of run?.nodes ?? []) if (node.error) (othersNoted ? notes : problems).push(`node "${node.name}" failed: ${String(node.error?.message ?? node.error).slice(0, 160)}`);
  for (const [key, want] of Object.entries(expect.output ?? {})) {
    const got = run?.output?.[key];
    if (!sameValue(want, got)) problems.push(`output ${key} is ${JSON.stringify(got)}, not ${JSON.stringify(want)}`);
  }
  for (const wanted of expect.nodes ?? []) {
    const node = (run?.nodes ?? []).find((item) => item.name === wanted.name);
    if (!node) problems.push(`node "${wanted.name}" did not run`);
    else if (wanted.status && node.status !== wanted.status) problems.push(`node "${wanted.name}" ended ${node.status}, not ${wanted.status}`);
  }
  for (const [i, wanted] of (expect.records ?? []).entries()) {
    const rows = recordsRead[i] ?? [];
    if (wanted.count !== undefined && rows.length !== wanted.count) problems.push(`${wanted.object}: ${rows.length} record(s) match, not ${wanted.count}`);
    for (const [field, want] of Object.entries(wanted.fields ?? {})) {
      const off = rows.filter((row) => !sameValue(want, row.properties?.[field]));
      if (off.length) problems.push(`${wanted.object}.${field} is ${JSON.stringify(off[0].properties?.[field])}, not ${JSON.stringify(want)}`);
    }
  }
  const noted = notes.length ? { notes: notes.map((note) => `on another record in the same run: ${note}`) } : {};
  if (problems.length) return { verdict: 'fail', problems, ...noted };
  return steps.look ? { verdict: 'look', problems: [], look: steps.look, ...noted } : { verdict: 'pass', problems: [], ...noted };
}

/** Pure: result.md, for the person and the loop. */
export function resultMarkdown(steps, run, recordsRead, outcome, at) {
  const lines = [`# ${steps.line}`, '', `- Verdict: ${outcome.verdict}`, `- Run: ${run?.runId ?? 'none'} (${run?.status ?? 'not started'})`, `- Checked at: ${at}`];
  if (outcome.look) lines.push(`- Needs a look: ${outcome.look}`);
  lines.push('', '## Steps', '', '| Node | Status | Error |', '| --- | --- | --- |');
  for (const node of run?.nodes ?? []) lines.push(`| ${node.name} | ${node.status} | ${node.error ? String(node.error?.message ?? node.error).replace(/\|/gu, '/').slice(0, 120) : ''} |`);
  lines.push('', '## Output', '', '```json', JSON.stringify(run?.output ?? null, null, 2), '```');
  (steps.expect?.records ?? []).forEach((wanted, i) => lines.push('', `## Records: ${wanted.object}`, '', '```json', JSON.stringify((recordsRead[i] ?? []).map((row) => ({ id: row.id, ...row.properties })), null, 2), '```'));
  if (outcome.problems.length) lines.push('', '## Failed', '', ...outcome.problems.map((problem) => `- ${problem}`));
  if (outcome.notes?.length) lines.push('', '## Noted', '', ...outcome.notes.map((note) => `- ${note}`));
  return `${lines.join('\n')}\n`;
}

/** Pure: the best-practice report as blocking checks and warnings. */
export function bestPracticeOf(reply) {
  const workflows = reply?.response?.workflows ?? reply?.workflows ?? [];
  const failing = workflows.flatMap((workflow) => (workflow.failing ?? []).map((check) => ({ ...check, workflowName: workflow.workflowName, score: workflow.score })));
  const key = (check) => `${check.checkId} ${check.impactedEntityName ?? ''}`;
  const unique = failing.filter((check, index) => failing.findIndex((other) => key(other) === key(check)) === index);
  return { score: workflows[0]?.score ?? null, blocking: unique.filter((check) => BLOCKING_IMPACT.has(String(check.checkImpact).toLowerCase())), warnings: unique.filter((check) => !BLOCKING_IMPACT.has(String(check.checkImpact).toLowerCase())) };
}

/** Pure: the best-practice step's proof. A blocking check is an issue the piece fixes; a warning goes in the summary. */
export function bestPracticeProof(piece, workflowId, report) {
  const name = (check) => `${check.checkTitle ?? check.checkId}${check.impactedEntityName ? ` on ${check.impactedEntityName}` : ''}`;
  return {
    workflowId,
    score: report.score,
    issues: report.blocking.map((check) => ({ id: `${piece}-bp-${check.checkId}`, owner: piece, what: name(check), evidence: `get_workflow_best_practice_report: ${check.checkImpact}, ${check.checkDescription ?? ''}`.trim() })),
    warnings: report.warnings.map(name),
  };
}

/** Pure: a step's proof from each line's result: one run id and result per line, and an issue per failed line. A line
 *  that needs a look stays "look" until the loop judges it, and the step writes no proof until then. The deployed
 *  proof's issues are `<piece>-live-A<n>`, so an answer about the test run's line never closes the deployed one; the
 *  baseline's are none, since what today's version fails is what the build changes. */
export function linesProof(piece, results, { kind = 'prove' } = {}) {
  const lines = [];
  const issues = [];
  for (const { id, line, run, outcome } of results) {
    if (outcome.verdict === 'cannot-prove') { lines.push({ id, result: 'cannot-prove', why: outcome.problems.join('; ') }); continue; }
    lines.push({ id, runId: run?.runId ?? null, result: outcome.verdict, ...(outcome.look ? { look: outcome.look } : {}), ...(outcome.notes?.length ? { notes: outcome.notes } : {}) });
    if (outcome.verdict === 'fail' && kind !== 'baseline') issues.push({ id: `${piece}-${kind === 'real-event' ? 'live-' : ''}${id}`, owner: piece, line: id, what: line, evidence: `run ${run?.runId ?? 'none'}: ${outcome.problems.join('; ')}` });
  }
  // Every check step's proof lists its issues, so the baseline's proof holds an empty list.
  return { issues, lines };
}

/** The run with every node read, 10 ids a read. `readNodes(ids)` answers one inspect reply. */
export async function withNodes(run, readNodes) {
  if ((run?.nodes ?? []).length || !(run?.nodeExecutions ?? []).length) return run;
  const ids = run.nodeExecutions.map((node) => node.nodeId);
  const nodes = [];
  let last = run;
  for (let at = 0; at < ids.length; at += NODES_PER_READ) {
    last = runOf(await readNodes(ids.slice(at, at + NODES_PER_READ)));
    nodes.push(...(last?.nodes ?? []));
  }
  return { ...run, ...last, nodes };
}

/** Pure: each node as the result shows it. */
export const nodesOf = (run) => (run?.nodes ?? []).map((node) => ({ name: node.name, type: node.type ?? null, status: node.status ?? node.runDetails?.status, error: node.error ?? null, output: node.output ?? node.runDetails?.output ?? null }));

/** Pure: what the run answered. A test run carries it on top; an inspected run only on its STOP node, the callable's
 *  "Respond to automation". */
export const outputOf = (run, nodes) => run?.output ?? nodes.filter((node) => node.type === 'STOP').at(-1)?.output ?? null;

// A run comes flat through the tool bridge ({ ok, runId, status, …, response }), where `response` is the run's own
// payload, or wrapped as { success, response: { runId, … } } in a session's transcript: only the wrapper is unwrapped.
const runOf = (reply) => (reply?.response?.runId ? reply.response : reply);

/** Pure: which round of a kind of proof this is (`baseline`, `result` or `deployed`), from the last one's saved json, and
 *  the suffix its seed names take: the first test round keeps the steps file's names; the baseline adds `_base` and the
 *  deployed proof `_live`; each later round adds its number. A name taken by an earlier round would fail a unique
 *  name, or meet a guard such as "one invoice per order", and its records stay until the run's cleanup. */
export function seedRound(kind, earlier) {
  const round = earlier ? (Number(earlier.round) || 1) + 1 : 1;
  const base = kind === 'baseline' ? '_base' : kind === 'deployed' ? '_live' : '';
  return { round, suffix: round > 1 ? `${base}_${round}` : base };
}

/** Seeds each group's records, every name with `suffix` added, and answers their ids, group by group. `logged(record)`
 *  writes each one to the undo log as soon as its id is read back. */
export async function seedAll(steps, { object, host, suffix = '', logged = () => {} }) {
  const seeded = [];
  for (const group of steps.seed ?? []) {
    const records = group.records.map((properties) => ({ ...properties, name: `${properties.name}${suffix}` }));
    await object('apply_record_edits', { host, objectId: group.object, edits: records.map((properties) => ({ op: 'create', properties })) });
    const ids = [];
    for (const record of records) {
      const found = await object('get_records', { host, objectId: group.object, filters: [{ field: 'name', op: 'EQUAL', values: [record.name] }], limit: 1 });
      const made = { id: found?.records?.[0]?.id ?? null, name: record.name };
      logged({ object: group.object, ...made });
      ids.push(made);
    }
    seeded.push(ids);
  }
  return seeded;
}

/** One line: seed, run, wait, read back. `automation` and `object` are tool callers: (name, args) => reply. */
export async function proveLine(steps, { automation, object, host, logged, suffix = '', waitMs = WAIT_MS, pollMs = POLL_MS, now = () => Date.now(), sleep = (ms) => new Promise((done) => setTimeout(done, ms)) }) {
  const seeded = await seedAll(steps, { object, host, logged, suffix });
  const started = await automation('trigger_workflow_run', { workflowId: steps.automation.id, runType: 'workflow_test', triggerInput: fillSeeds(steps.trigger?.input ?? {}, seeded) });
  let run = runOf(started);
  const until = now() + (steps.waitSeconds ? steps.waitSeconds * 1000 : waitMs);
  while (RUNNING.has(run?.status) && now() < until) {
    await sleep(pollMs);
    const read = await automation('inspect_workflow_run', { workflowId: steps.automation.id, runId: run.runId, runType: 'workflow_test' });
    run = { ...run, ...runOf(read) };
  }
  // A run read back by inspect names its nodes only when asked for them by id.
  if (!going(run)) run = await withNodes(run, (nodeIds) => automation('inspect_workflow_run', { workflowId: steps.automation.id, runId: run.runId, runType: 'workflow_test', nodeIds }));
  const nodes = nodesOf(run);
  const recordsRead = [];
  for (const wanted of steps.expect?.records ?? []) {
    const found = await object('get_records', { host, objectId: wanted.object, filters: fillSeeds(wanted.filters ?? [], seeded), limit: 50 });
    recordsRead.push(found?.records ?? []);
  }
  const shaped = { runId: run?.runId ?? null, status: run?.status ?? null, output: outputOf(run, nodes), nodes };
  return { run: shaped, seeded, recordsRead, outcome: judge(steps, shaped, recordsRead) };
}

/** After the deploy: one line on the deployed version, on fresh seed records of its own (`_live`): the test run's
 *  records already carry the test run's effects, so a guard such as "one invoice per order" would make the deployed
 *  run do nothing on them. A callable is run; a record trigger gets its real event (one fresh record changed) and one
 *  wait for the run it starts. No run in the wait is "cannot-prove", never a hang. `again` ({ eventAt, seeded }) looks
 *  once more for the run an earlier event started, with no new seed and no new event. */
export async function proveDeployed(steps, { automation, object, host, logged, again = null, suffix = '_live', pollMs = POLL_MS, now = () => Date.now(), sleep = (ms) => new Promise((done) => setTimeout(done, ms)) }) {
  const deployed = steps.deployed ?? {};
  // A schedule starts only at its own time: no call starts the deployed version by hand, so waiting proves nothing.
  if (deployed.schedule) return { run: null, recordsRead: [], outcome: { verdict: 'cannot-prove', problems: [`a schedule starts only at its own time (${deployed.schedule}); the test run proved the logic`] } };
  const read = async (runId, nodeIds) => {
    try { return runOf(await automation('inspect_workflow_run', { workflowId: steps.automation.id, runId, runType: 'workflow', ...(nodeIds ? { nodeIds } : {}) })); }
    catch (error) { if (NOT_INDEXED.test(String(error.message))) return { runId, status: null }; throw error; }
  };
  let run = null;
  let seeded = again?.seeded ?? null;
  let eventAt = again?.eventAt ?? null;
  if (deployed.event) {
    if (!again) {
      seeded = await seedAll(steps, { object, host, suffix, logged });
      const [group, index] = deployed.event.seed ?? [0, 0];
      const target = seeded[group]?.[index];
      const objectId = steps.seed?.[group]?.object;
      const found = await object('get_records', { host, objectId, filters: [{ field: 'name', op: 'EQUAL', values: [target?.name] }], limit: 1 });
      const record = found?.records?.[0];
      if (!record) return { run: null, recordsRead: [], seeded, outcome: { verdict: 'fail', problems: [`the seeded record ${target?.name} is gone, so no event can be made`] } };
      eventAt = now();
      await object('apply_record_edits', { host, objectId, edits: [{ op: 'update', recordId: record.id, expectedVersion: record.version, properties: deployed.event.set }] });
    }
    // A second look checks once; the first waits the trigger's interval.
    const until = again ? now() : eventAt + (deployed.waitSeconds ? deployed.waitSeconds * 1000 : EVENT_WAIT_MS);
    do {
      const listed = runOf(await automation('list_workflow_runs', { workflowId: steps.automation.id, runType: 'workflow' }));
      const started = (listed?.runs ?? []).filter((item) => (item.startTime ?? 0) >= eventAt - 5_000).at(-1);
      if (started && !RUNNING.has(started.status)) { run = await read(started.runId); if (!going(run)) break; run = null; }
      if (now() >= until) break;
      await sleep(pollMs);
    } while (now() <= until);
    if (!run) return { run: null, recordsRead: [], seeded, eventAt, outcome: { verdict: 'cannot-prove', problems: [`no run of the deployed automation came within ${Math.round((now() - eventAt) / 1000)} s of the event`] } };
  } else {
    seeded = await seedAll(steps, { object, host, suffix, logged });
    run = runOf(await automation('trigger_workflow_run', { workflowId: steps.automation.id, runType: 'workflow', triggerInput: fillSeeds(steps.trigger?.input ?? {}, seeded) }));
    const until = now() + WAIT_MS;
    while (going(run) && now() < until) { await sleep(pollMs); run = { ...run, ...(await read(run.runId)) }; }
  }
  if (!going(run)) run = await withNodes(run, (nodeIds) => read(run.runId, nodeIds));
  const nodes = nodesOf(run);
  const recordsRead = [];
  for (const wanted of steps.expect?.records ?? []) recordsRead.push((await object('get_records', { host, objectId: wanted.object, filters: fillSeeds(wanted.filters ?? [], seeded), limit: 50 }))?.records ?? []);
  const shaped = { runId: run?.runId ?? null, status: run?.status ?? null, output: outputOf(run, nodes), nodes };
  // The deployed run is judged by the same expectations as the test run, except a look: the test run settled that.
  return { run: shaped, recordsRead, seeded, eventAt, outcome: judge({ ...steps, look: null }, shaped, recordsRead, { othersNoted: Boolean(deployed.event) && (steps.expect?.records ?? []).length > 0 }) };
}

/** The line folders of a piece, in number order: the one named, else every one with a steps file. */
export function lineFolders(pieceDir, only = null) {
  const base = path.join(pieceDir, 'accept');
  const all = fs.existsSync(base) ? fs.readdirSync(base).filter((name) => fs.existsSync(path.join(base, name, 'steps.json'))) : [];
  all.sort((left, right) => Number(left) - Number(right));
  return only ? all.filter((name) => name === String(only)) : all;
}

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const writeJson = (file, value) => fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);

// Every result of one kind (result, baseline, deployed) the piece has, as linesProof takes them.
function resultsOf(pieceDir, kind) {
  return lineFolders(pieceDir).flatMap((name) => {
    const file = path.join(pieceDir, 'accept', name, `${kind}.json`);
    if (!fs.existsSync(file)) return [];
    const saved = readJson(file);
    return [{ id: `A${name}`, line: saved.line, run: saved.run, outcome: saved.outcome }];
  });
}

async function main() {
  const { values } = parseArgs({ options: { run: { type: 'string' }, piece: { type: 'string' }, line: { type: 'string' }, baseline: { type: 'boolean' }, 'best-practice': { type: 'string' }, deployed: { type: 'boolean' }, again: { type: 'boolean' }, json: { type: 'boolean' } } });
  if (!values.run || !/^p[1-9]\d*$/u.test(values.piece ?? '')) {
    console.error('Usage: node prove.mjs --run <R> --piece <p1> [--line <n>] [--baseline] [--best-practice <workflowId>] [--deployed [--again]] [--json]');
    return 2;
  }
  const runDir = path.resolve(values.run);
  const piece = values.piece;
  const pieceDir = path.join(runDir, piece);
  const { openTools, forEachItem } = await import('../../../scripts/tool-calls.mjs');
  const { canonicalCwd, tenantForFolder } = await import('../../../scripts/folder/local.mjs');
  const host = `https://${tenantForFolder(canonicalCwd(process.cwd()))}`;
  const automationTools = openTools('automation-code');
  const objectTools = openTools('object');
  const say = (text, data) => console.log(values.json ? JSON.stringify(data) : text);
  try {
    if (values['best-practice']) {
      const report = bestPracticeOf(await automationTools.call('get_workflow_best_practice_report', { workflowIds: [values['best-practice']] }));
      const lines = ['# Best-practice report', '', `- Score: ${report.score}`, `- Blocking: ${report.blocking.length}`, `- Warnings: ${report.warnings.length}`, ''];
      for (const check of [...report.blocking, ...report.warnings]) lines.push(`- ${BLOCKING_IMPACT.has(String(check.checkImpact).toLowerCase()) ? 'BLOCKING' : 'warning'} · ${check.checkTitle} · ${check.impactedEntityName ?? ''} · ${check.checkDescription}`);
      fs.mkdirSync(pieceDir, { recursive: true });
      fs.writeFileSync(path.join(pieceDir, 'best-practice.md'), `${lines.join('\n')}\n`);
      writeJson(path.join(pieceDir, 'proof-best-practice.json'), bestPracticeProof(piece, values['best-practice'], report));
      say(`best-practice: score ${report.score}, ${report.blocking.length} blocking, ${report.warnings.length} warning(s)`, report);
      return report.blocking.length ? 1 : 0;
    }

    // Every record the script makes goes in the run's undo log the moment its id is read back.
    const job = (name) => `${piece}.${values.deployed ? 'real-event' : values.baseline ? 'baseline' : 'prove'} A${name}`;
    const logFor = (name) => (made) => addEntry(runDir, { op: 'create', object: made.object, record: made.id ?? made.name, job: job(name), note: made.id ? made.name : `${made.name}: its id was not read back; find it by name` });

    if (values.deployed) {
      const names = lineFolders(pieceDir).filter((name) => readJson(path.join(pieceDir, 'accept', name, 'steps.json')).deployed)
        .filter((name) => !values.again || readJson(path.join(pieceDir, 'accept', name, 'deployed.json')).outcome?.verdict === 'cannot-prove');
      if (!names.length) { say(values.again ? 'prove --deployed --again: no line is waiting on its run' : 'prove --deployed: no line has a "deployed" block', {}); return 2; }
      for (const name of names) {
        const dir = path.join(pieceDir, 'accept', name);
        const steps = readJson(path.join(dir, 'steps.json'));
        const earlier = values.again ? readJson(path.join(dir, 'deployed.json')) : null;
        const again = earlier?.eventAt ? { eventAt: earlier.eventAt, seeded: earlier.seeded } : null;
        if (values.again && !again) continue;
        // A second look seeds nothing, so it keeps the round of the event it looks for.
        const file = path.join(dir, 'deployed.json');
        const { round, suffix } = values.again ? { round: earlier.round ?? 1, suffix: '' } : seedRound('deployed', fs.existsSync(file) ? readJson(file) : null);
        const proved = await proveDeployed(steps, { automation: automationTools.call, object: objectTools.call, host, logged: logFor(name), again, suffix });
        const at = new Date().toISOString();
        fs.writeFileSync(path.join(dir, 'deployed.md'), resultMarkdown({ ...steps, line: `${steps.line} (deployed)` }, proved.run, proved.recordsRead, proved.outcome, at));
        writeJson(file, { line: steps.line, at, round, ...proved });
        console.log(`A${name} deployed: ${proved.outcome.verdict}${proved.outcome.problems.length ? ` — ${proved.outcome.problems.join('; ')}` : ''}`);
      }
      const results = resultsOf(pieceDir, 'deployed');
      writeJson(path.join(pieceDir, 'proof-real-event.json'), linesProof(piece, results, { kind: 'real-event' }));
      const verdicts = results.map((result) => result.outcome.verdict);
      if (verdicts.includes('fail')) return 1;
      return verdicts.includes('cannot-prove') ? 4 : 0;
    }

    const kind = values.baseline ? 'baseline' : 'result';
    const names = lineFolders(pieceDir, values.line);
    if (!names.length) { say('prove: no line to prove: write R/<piece>/accept/<n>/steps.json first', {}); return 2; }
    const results = await forEachItem(names, async (name) => {
      const dir = path.join(pieceDir, 'accept', name);
      const steps = readJson(path.join(dir, 'steps.json'));
      const problems = stepsProblems(steps);
      if (problems.length) throw new Error(`steps.json: ${problems.join('; ')}`);
      const file = path.join(dir, `${kind}.json`);
      const { round, suffix } = seedRound(kind, fs.existsSync(file) ? readJson(file) : null);
      const proved = await proveLine(steps, { automation: automationTools.call, object: objectTools.call, host, logged: logFor(name), suffix });
      const at = new Date().toISOString();
      fs.writeFileSync(path.join(dir, `${kind}.md`), resultMarkdown(steps, proved.run, proved.recordsRead, proved.outcome, at));
      writeJson(file, { line: steps.line, at, round, ...proved });
      return proved.outcome;
    });
    for (const result of results) console.log(`A${result.item}: ${result.ok ? result.value.verdict : 'error'}${result.ok && result.value.problems.length ? ` — ${result.value.problems.join('; ')}` : ''}${result.ok ? '' : ` — ${result.error}`}`);
    const step = values.baseline ? 'baseline' : 'prove';
    writeJson(path.join(pieceDir, `proof-${step}.json`), linesProof(piece, resultsOf(pieceDir, kind), { kind: step }));
    if (results.some((result) => !result.ok || result.value.verdict === 'fail')) return 1;
    return results.some((result) => result.value.verdict === 'look') ? 3 : 0;
  } finally {
    automationTools.close();
    objectTools.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  main().then((code) => { process.exitCode = code; }, (error) => { console.error(error.message); process.exitCode = 1; });
}
