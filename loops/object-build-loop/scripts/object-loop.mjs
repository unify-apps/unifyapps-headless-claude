#!/usr/bin/env node
// object-loop.mjs — the object build loop's reads and checks. Node 22, no packages.
//   node object-loop.mjs <file|snapshot|compare|diff> [flags] [--json]   (--help for each)
// It only reads: the source file on disk, and the solution's tenant through UnifyApps Headless's own tool
// bridge (scripts/tool-calls.mjs). It writes only into the folder --run names: a build run's piece folder
// (<run>/<piece>). It never writes an object or a row: the FDE agent does.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { compareLine, compareRows, emptyColumns, likelyKey, matchColumns, readSource, typeMismatches, whereFilter } from './lib/rows.mjs';
import { diffLine, diffObject } from './lib/objects.mjs';
import { dependentsMarkdown, mergeUsers, notCheckedLines, resourceOf, searchWords, usesInCode } from './lib/dependents.mjs';
import { PROOF_STATUSES, REPORT_COLUMNS, otherTenantSteps, reportMarkdown, reportRows, sheetRows } from './lib/report.mjs';
import { spawnSync } from 'node:child_process';

const PLUGIN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
// get_records answers at most 200 rows a call.
const PAGE = 200;
// Above this many stored rows a compare by key reads too long to wait for; the count alone is compared.
const MAX_COMPARE_ROWS = 100_000;
const PARTS = ['fields', 'fieldDefinitions', 'picklists', 'indexes', 'settings'];
// Automations the name and tag search found that are opened and read; each is one call, and 60 at 4 at once
// stays near a minute. The rest are named under Not checked.
const OPEN_CAP = 60;
// search_workflows answers at most this many per name or tag.
const SEARCH_LIMIT = 50;

const HELP = {
  file: `file <path> [--object <id>] [--json]
  What a source file holds before anything is asked: its columns, row count, repeated column names, empty
  columns and likely key. With --object, also which columns match the object's fields and which values do
  not fit a field's type.`,
  snapshot: `snapshot --object <id> [--object <id> …] --run <piece folder> [--json]
  Saves each object as it is now (fields, field types, picklists, indexes, settings) and its row count in
  <run>/objects-before/<id>.json, for diff to compare with later. Run it before the yes, before any write.`,
  compare: `compare --object <id> --source <file> --run <piece folder> [--key <column>] [--map <column>=<field> …] [--keep-extra] [--json]
  Every stored row of the object against the file, by key: "n of n match", the rows that differ, the rows
  only in the file or only on the tenant, and repeated keys. --key is the file's key column (else the
  likely key); --map pairs a column with the field the plan loaded it into when their names differ (a
  repeated "Email" read as "Email (2)" and loaded as work_email); --keep-extra passes rows only on the
  tenant (rows users added that the plan keeps).
  Writes <run>/evidence/rows-<id>.json. Exit 1 when the rows do not match.`,
  count: `count --object <id> --run <piece folder> --expect <n|all> [--where <field>=<value> …] [--json]
  Proves a row write that has no source file, such as "set status to open on every old row": the rows
  matching every --where (equal values; <field>= with nothing after it: no value) against --expect, a number or
  "all" (every row of the object).
  Rows the plan writes from its own list are proven with compare instead, the list saved as a .json file.
  Writes <run>/evidence/rows-<id>.json. Exit 1 when the count misses.`,
  dependents: `dependents --object <id> [--object <id> …] --run <piece folder> [--tag <tag> …] [--word <word> …] [--after] [--json]
  Find what uses it: every automation and page that reads or writes each object. Joins the solution's own
  wiring (ua impact), the tenant's automations whose name holds a word of the object's name (or a
  --word) or that carry a --tag, opened and read for the object, and each app's data sources. Writes
  <run>/dependents.json and .md (--after: dependents-after, the second scan after a move), always with a
  Not checked list: no tool lists everything that uses an object across the tenant.`,
  proof: `proof --kind <automation|page|code-app|user> --id <id> --name <name> --status <pass|read-check|parked|fail> --line "<what was seen>" --run <piece folder> [--run-id <id>] [--version <n>] [--json]
  Records the proof of something checked with a tool read: an automation's test run (pass needs --run-id
  and the deployed --version read back), a page's data source read, a code app's source read back naming
  the new object, a user's value read back. Writes
  <run>/evidence/<kind>-<id>.json.`,
  report: `report --run <piece folder> [--title <text>] [--json]
  One row per plan task with its proof: <run>/report.xlsx, report.md, and other-tenant.md with the steps to
  repeat the change on another tenant. In a piece folder it reads the tasks of this piece's own plan
  (<piece folder>/plan.json).`,
  diff: `diff --object <id> --run <piece folder> [--planned <field,field,…>] [--json]
  The object now against <run>/objects-before/<id>.json: fields added, removed or retyped, picklists and
  indexes changed, and, with --planned, any change the plan did not name. A new object has no snapshot:
  every field is added. Writes <run>/evidence/object-<id>.json. Exit 1 on a change the plan did not name.`,
};

class UsageError extends Error {}
const usage = (text) => new UsageError(text);
// What proof records: a check made with a tool read, not with one of this script's own reads.
const PROOF_KINDS = ['automation', 'page', 'code-app', 'user'];
const fileSafe = (id) => String(id).replace(/[^A-Za-z0-9_.-]+/gu, '_');

async function openServer(server, cwd) {
  const { openTools, forEachItem } = await import(pathToFileURL(path.join(PLUGIN, 'scripts', 'tool-calls.mjs')).href);
  const { canonicalCwd, tenantForFolder } = await import(pathToFileURL(path.join(PLUGIN, 'scripts', 'workspace', 'local.mjs')).href);
  const host = tenantForFolder(canonicalCwd(cwd));
  if (!host) throw usage('this folder is not set up on a tenant: run it from the solution folder');
  const tools = openTools(server, { cwd });
  // The application-builder and object tools name the tenant on every call; the others read it from the session.
  const withHost = ['automation-code', 'solution', 'code-builder'].includes(server) ? {} : { host };
  return { call: (name, args) => tools.call(name, { ...withHost, ...args }), close: tools.close, forEachItem };
}

/** One ua CLI read in the solution folder, as JSON; a failure answers { error }. */
function uaJson(args, { cwd, session }) {
  const result = spawnSync(process.execPath, [path.join(PLUGIN, 'scripts', 'ua.mjs'), ...args, '--json', ...(session ? ['--session', session] : [])], { cwd, encoding: 'utf8' });
  try { return JSON.parse(result.stdout); } catch { return { error: { message: (result.stderr || result.stdout || `exit ${result.status}`).trim().split('\n')[0] } }; }
}

const openObjectTools = (cwd) => openServer('object', cwd);

async function readObject(tools, objectId) {
  const answer = await tools.call('get_objects', { objectIds: [objectId], parts: PARTS });
  const object = answer?.objects?.[0];
  if (!object) throw new Error(`${objectId}: get_objects found no such object${answer?.missing?.length ? ` (missing: ${answer.missing.join(', ')})` : ''}`);
  return object;
}

const countOf = async (tools, objectId) => (await tools.call('get_records', { objectId, limit: 1 }))?.total ?? 0;

/** Every stored row, PAGE at a time, 4 pages at once. */
async function readAllRows(tools, objectId) {
  const { forEachItem } = await import(pathToFileURL(path.join(PLUGIN, 'scripts', 'tool-calls.mjs')).href);
  const first = await tools.call('get_records', { objectId, limit: PAGE, offset: 0 });
  const total = first?.total ?? first?.records?.length ?? 0;
  if (total > MAX_COMPARE_ROWS) return { total, records: null };
  const offsets = [];
  for (let offset = PAGE; offset < total; offset += PAGE) offsets.push(offset);
  const pages = await forEachItem(offsets, (offset) => tools.call('get_records', { objectId, limit: PAGE, offset }));
  const failed = pages.find((page) => !page.ok);
  if (failed) throw new Error(`get_records at offset ${failed.item} failed: ${failed.error}`);
  return { total, records: [...(first?.records ?? []), ...pages.flatMap((page) => page.value?.records ?? [])] };
}

function writeEvidence(run, name, data) {
  const file = path.join(run, 'evidence', name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
  return file;
}

function sourceOf(file) {
  if (!file) throw usage('--source <file> is required');
  if (!fs.existsSync(file)) throw usage(`no file at ${file}`);
  return readSource(file, fs.readFileSync(file));
}

async function fileFacts(values, positionals) {
  const file = positionals[0] ?? values.source;
  const source = sourceOf(file);
  const facts = { file: path.basename(file), rows: source.rows.length, columns: source.columns, repeated: source.repeated,
    empty: emptyColumns(source), likelyKey: likelyKey(source) };
  const [objectId] = values.object ?? [];
  if (objectId) {
    const tools = await openObjectTools(values.solution);
    try {
      const object = await readObject(tools, objectId);
      const { map, unmatched } = matchColumns(source.columns, object.fields ?? Object.keys(object.fieldDefinitions ?? {}));
      Object.assign(facts, { object: objectId, matched: map, unmatchedColumns: unmatched,
        fieldsWithNoColumn: (object.fields ?? []).filter((field) => !Object.values(map).includes(field)),
        typeMismatches: typeMismatches(source, map, object.fieldDefinitions) });
    } finally { await tools.close(); }
  }
  const lines = [`${facts.file}: ${facts.rows} rows, ${facts.columns.length} columns, likely key ${facts.likelyKey ?? 'none'}`];
  if (facts.repeated.length) lines.push(`repeated column names: ${facts.repeated.join(', ')}`);
  if (facts.empty.length) lines.push(`empty columns: ${facts.empty.join(', ')}`);
  if (facts.unmatchedColumns?.length) lines.push(`columns with no field: ${facts.unmatchedColumns.join(', ')}`);
  if (facts.fieldsWithNoColumn?.length) lines.push(`fields with no column: ${facts.fieldsWithNoColumn.join(', ')}`);
  for (const bad of facts.typeMismatches ?? []) lines.push(`${bad.count} values in ${bad.column} do not fit ${bad.field} (${bad.type})`);
  return { data: facts, text: lines.join('\n') };
}

async function snapshot(values) {
  const run = runOf(values);
  const ids = values.object ?? [];
  if (!ids.length) throw usage('--object <id> is required');
  const tools = await openObjectTools(values.solution);
  try {
    const saved = [];
    for (const objectId of ids) {
      const object = await readObject(tools, objectId);
      const rows = await countOf(tools, objectId);
      const file = path.join(run, 'objects-before', `${fileSafe(objectId)}.json`);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, `${JSON.stringify({ ...object, rowCount: rows }, null, 2)}\n`);
      saved.push({ object: objectId, fields: (object.fields ?? []).length, rows, file });
    }
    return { data: { saved }, text: saved.map((item) => `${item.object}: ${item.fields} fields, ${item.rows} rows → ${item.file}`).join('\n') };
  } finally { await tools.close(); }
}

/** The --map pairs, each column and field checked against the file and the object. */
function columnPairs(pairs = [], columns, fields) {
  const map = {};
  for (const pair of pairs) {
    const at = pair.lastIndexOf('=');
    const column = pair.slice(0, at).trim();
    const field = pair.slice(at + 1).trim();
    if (at < 1 || !field) throw usage(`--map ${pair}: write it as <column>=<field>`);
    if (!columns.includes(column)) throw usage(`--map ${pair}: no column ${column} (${columns.join(', ')})`);
    if (!fields.includes(field)) throw usage(`--map ${pair}: no field ${field} (${fields.join(', ')})`);
    map[column] = field;
  }
  return map;
}

async function compare(values) {
  const run = runOf(values);
  const [objectId] = values.object ?? [];
  if (!objectId) throw usage('--object <id> is required');
  const source = sourceOf(values.source);
  const key = values.key ?? likelyKey(source);
  if (!key) throw usage(`${path.basename(values.source)} has no column whose values are all present and all different: name the key with --key <column>`);
  if (!source.columns.includes(key)) throw usage(`--key ${key} is not a column of ${path.basename(values.source)} (${source.columns.join(', ')})`);
  const tools = await openObjectTools(values.solution);
  try {
    const object = await readObject(tools, objectId);
    const fields = object.fields ?? Object.keys(object.fieldDefinitions ?? {});
    const map = { ...matchColumns(source.columns, fields).map, ...columnPairs(values.map, source.columns, fields) };
    if (!map[key]) throw usage(`the key column ${key} matches no field of ${objectId}: pair it with --map "${key}=<field>"`);
    const { total, records } = await readAllRows(tools, objectId);
    let result;
    if (records == null) {
      // Too many rows to read one by one: the count is still compared, and the line says the keys were not.
      result = { inFile: source.rows.length, onTenant: total, matched: 0, differ: [], onlyInFile: [], onlyOnTenant: [], repeatedInFile: [], repeatedOnTenant: [], keysNotCompared: true };
    } else {
      result = compareRows({ source, tenantRows: records, key, keyField: map[key], map });
    }
    const keepExtra = Boolean(values['keep-extra']);
    const ok = !result.keysNotCompared && result.matched === result.inFile && !result.differ.length && !result.onlyInFile.length
      && !result.repeatedInFile.length && !result.repeatedOnTenant.length && (keepExtra || !result.onlyOnTenant.length);
    const line = result.keysNotCompared ? `${total} rows on the tenant, ${result.inFile} in the file; keys not compared (over ${MAX_COMPARE_ROWS} rows)` : compareLine(result);
    const evidence = { object: objectId, objectName: object.name ?? null, check: 'compare', source: path.basename(values.source), key, keyField: map[key], keepExtra, ok, line, ...result };
    const file = writeEvidence(run, `rows-${fileSafe(objectId)}.json`, evidence);
    return { data: { ...evidence, file }, text: `${objectId}: ${line}${ok ? '' : ' — NOT A MATCH'}\n→ ${file}`, exit: ok ? 0 : 1 };
  } finally { await tools.close(); }
}

async function diff(values) {
  const run = runOf(values);
  const [objectId] = values.object ?? [];
  if (!objectId) throw usage('--object <id> is required');
  const beforeFile = path.join(run, 'objects-before', `${fileSafe(objectId)}.json`);
  const before = fs.existsSync(beforeFile) ? JSON.parse(fs.readFileSync(beforeFile, 'utf8')) : null;
  const planned = values.planned ? values.planned.split(',').map((field) => field.trim()).filter(Boolean) : null;
  const tools = await openObjectTools(values.solution);
  try {
    const after = await readObject(tools, objectId);
    const changes = diffObject(before, after, planned);
    const ok = changes.unplanned.length === 0;
    const line = diffLine(changes);
    const evidence = { object: objectId, objectName: after.name ?? null, new: before == null, planned, ok, line, ...changes };
    const file = writeEvidence(run, `object-${fileSafe(objectId)}.json`, evidence);
    return { data: { ...evidence, file }, text: `${objectId}: ${before == null ? 'new object, ' : ''}${line}\n→ ${file}`, exit: ok ? 0 : 1 };
  } finally { await tools.close(); }
}

async function count(values) {
  const run = runOf(values);
  const [objectId] = values.object ?? [];
  if (!objectId) throw usage('--object <id> is required');
  if (values.expect == null) throw usage('--expect <n|all> is required');
  const where = (values.where ?? []).map((clause) => {
    const filter = whereFilter(clause);
    if (!filter) throw usage(`--where ${clause}: write it as <field>=<value>`);
    return filter;
  });
  const tools = await openObjectTools(values.solution);
  try {
    const object = await readObject(tools, objectId);
    const all = await countOf(tools, objectId);
    const matching = where.length ? (await tools.call('get_records', { objectId, limit: 1, filters: where, match: 'all' }))?.total ?? 0 : all;
    const expected = values.expect === 'all' ? all : Number(values.expect);
    if (!Number.isFinite(expected)) throw usage('--expect must be a number or all');
    const ok = matching === expected;
    const filter = where.length ? ` where ${where.map((clause) => (clause.op === 'MISSING' ? `${clause.field} is empty` : `${clause.field} = ${clause.values[0]}`)).join(' and ')}` : '';
    const line = `${matching} rows${filter}, expected ${expected}${values.expect === 'all' ? ' (all)' : ''}`;
    const evidence = { object: objectId, objectName: object.name ?? null, check: 'count', where, expected, matching, total: all, ok, line };
    // Its own file, so a count never replaces the compare of the same object.
    const file = writeEvidence(run, `rows-${fileSafe(objectId)}-count.json`, evidence);
    return { data: { ...evidence, file }, text: `${objectId}: ${line}${ok ? '' : ' — NOT A MATCH'}\n→ ${file}`, exit: ok ? 0 : 1 };
  } finally { await tools.close(); }
}

async function dependents(values) {
  const run = runOf(values);
  const ids = values.object ?? [];
  if (!ids.length) throw usage('--object <id> is required');
  const cwd = values.solution;
  const session = values.session ?? process.env.CLAUDE_CODE_SESSION_ID;
  const tags = values.tag ?? [];
  const failures = [];
  const context = uaJson(['entity', 'context', 'solution'], { cwd, session });
  if (context.error) failures.push({ what: 'the solution\'s own list of apps and automations', error: context.error.message });
  const cache = context.cache ?? {};
  const apps = cache.apps ?? [];
  const inSolution = new Set([...(cache.automations ?? []).map((item) => item.id), ...apps.map((app) => app.id)]);

  const objectTools = await openObjectTools(cwd);
  const automationTools = await openServer('automation-code', cwd);
  const appTools = await openServer('application-builder', cwd);
  const solutionTools = await openServer('solution', cwd);
  const codeTools = await openServer('code-builder', cwd);
  try {
    const objects = [];
    for (const objectId of ids) {
      try { objects.push({ id: objectId, name: (await readObject(objectTools, objectId)).name ?? null }); }
      catch (error) { objects.push({ id: objectId, name: null }); failures.push({ what: `object ${objectId}`, error: error.message }); }
    }
    // The other solutions that hold an object are where its users most likely are: their automations are opened
    // first and their apps searched, before any name search.
    const { automations: related, apps: otherApps, solutions: otherSolutions } = await relatedOf(objects, { solutionTools, thisSolution: cache.solution?.id ?? null, inSolution, failures });
    // Automations: every name word and tag search, deduplicated; the solution's own come from impact instead.
    const words = [...new Set([...objects.flatMap((object) => searchWords(object.name)), ...(values.word ?? []).map((word) => word.toLowerCase())])];
    const searches = [...objects.filter((object) => object.name).map((object) => ({ nameContains: object.name })), ...words.map((word) => ({ nameContains: word })), ...tags.map((tag) => ({ tag }))];
    const found = new Map();
    for (const search of searches) {
      try {
        const answer = await automationTools.call('search_workflows', { ...search, limit: SEARCH_LIMIT });
        for (const workflow of answer?.workflows ?? []) found.set(workflow.workflowId, { id: workflow.workflowId, name: workflow.name, deployed: workflow.deployment?.status ?? null });
      } catch (error) { failures.push({ what: `automations by ${JSON.stringify(search)}`, error: error.message }); }
    }
    for (const id of related.keys()) found.delete(id);
    const candidates = [...[...related].map(([id, solution]) => ({ id, name: id, deployed: null, solution })), ...found.values()].filter((workflow) => !inSolution.has(workflow.id));
    const toOpen = candidates.slice(0, OPEN_CAP);
    const skipped = candidates.slice(OPEN_CAP).map((workflow) => workflow.name);
    const opened = await automationTools.forEachItem(toOpen, (workflow) => automationTools.call('open_workflow', { workflowId: workflow.id }));
    for (const result of opened.filter((item) => !item.ok)) failures.push({ what: `automation ${result.item.name}`, error: result.error });

    // A code app names an object in its source, not in its data sources, so each one's source is read once for every object.
    const allApps = [...apps.map((own) => ({ ...own, inSolution: true })), ...otherApps];
    const codeApps = await codeAppsOf(allApps, { codeTools, cwd, failures });

    const users = [];
    const notChecked = [];
    for (const object of objects) {
      const impact = uaJson(['impact', 'object', object.id], { cwd, session });
      if (impact.error) failures.push({ what: `the solution's wiring of ${object.name ?? object.id}`, error: impact.error.message });
      const automations = opened.filter((item) => item.ok)
        .map((item) => ({ ...item.item, name: /^name\s+(.+)$/mu.exec(String(item.value?.summary ?? ''))?.[1]?.trim() ?? item.item.name, deployed: item.item.deployed ?? item.value?.deployment?.status ?? null, uses: usesInCode(item.value?.code, object.id) }))
        .filter((item) => item.uses.length);
      const pages = [];
      for (const app of allApps.filter((item) => !codeApps.some((code) => code.id === item.id))) {
        try {
          const matches = (await appTools.call('search_app', { interfaceId: app.id, query: object.id }))?.matches ?? [];
          const byPage = new Map();
          for (const match of matches.filter((item) => item.kind === 'data-source')) byPage.set(match.pageId, [...(byPage.get(match.pageId) ?? []), match.dataSourceId]);
          for (const [pageId, dataSourceIds] of byPage) {
            const sources = (await appTools.call('get_data_sources', { interfaceId: app.id, pageId, dataSourceIds }))?.dataSources ?? {};
            const pageName = (app.pages ?? []).find((page) => page.id === pageId)?.name ?? null;
            for (const dataSourceId of dataSourceIds) pages.push({ appId: app.id, appName: app.name, pageId, pageName, dataSourceId, resource: resourceOf(sources[dataSourceId]), inSolution: app.inSolution, solution: app.solution ?? null });
          }
        } catch (error) { failures.push({ what: `app ${app.name ?? app.id}`, error: error.message }); }
      }
      const codeUses = codeApps.map((app) => ({ ...app, lines: sourceMentions(app.files, object.id) })).filter((app) => app.lines.length);
      users.push(...mergeUsers({ objectId: object.id, impactRows: impact.rows ?? [], automations, pages, codeApps: codeUses, inSolution }));
      notChecked.push(...(impact.rows ?? []).filter((row) => row.certainty === 'unknown').map((row) => `${row.entity?.kind} ${row.entity?.name ?? row.entity?.id}: ${row.why}`));
    }
    notChecked.unshift(...notCheckedLines({ objectName: objects.map((object) => object.name ?? object.id).join(', '), words, tags, skipped, cap: OPEN_CAP, failures, otherSolutions }));
    const data = { objects, users, notChecked, searched: { searches: searches.length, opened: toOpen.length, apps: apps.length + otherApps.length, otherSolutions } };
    const base = values.after ? 'dependents-after' : 'dependents';
    fs.writeFileSync(path.join(run, `${base}.json`), `${JSON.stringify(data, null, 2)}\n`);
    fs.writeFileSync(path.join(run, `${base}.md`), dependentsMarkdown({ ...data, after: Boolean(values.after) }));
    const outside = users.filter((user) => !user.inSolution).length;
    const text = `${users.length} automations, pages and code apps use ${objects.map((object) => object.name ?? object.id).join(', ')} (${outside} outside this solution); ${toOpen.length} automations opened; not checked: ${notChecked.length} lines\n→ ${path.join(run, `${base}.md`)}`;
    return { data: { ...data, file: path.join(run, `${base}.json`) }, text };
  } finally {
    await Promise.all([objectTools.close(), automationTools.close(), appTools.close(), solutionTools.close(), codeTools.close()]);
  }
}

function proof(values) {
  const run = runOf(values);
  if (!PROOF_KINDS.includes(values.kind)) throw usage(`--kind must be ${PROOF_KINDS.join(', ')}`);
  if (!values.id || !values.name) throw usage('--id and --name are required');
  if (!PROOF_STATUSES.includes(values.status)) throw usage(`--status must be one of ${PROOF_STATUSES.join(', ')}`);
  if (!values.line) throw usage('--line "<what was seen>" is required');
  // A passing automation is one whose test run passed on the version that is deployed: both are named.
  if (values.kind === 'automation' && values.status === 'pass' && (!values['run-id'] || values.version == null)) {
    throw usage('a passing automation needs --run-id (its test run) and --version (the deployed version read back)');
  }
  const evidence = { kind: values.kind, object: values.id, objectName: values.name, status: values.status, ok: values.status !== 'fail',
    line: values.line, runId: values['run-id'] ?? null, version: values.version ?? null };
  const file = writeEvidence(run, `${values.kind}-${fileSafe(values.id)}.json`, evidence);
  return { data: { ...evidence, file }, text: `${values.kind} ${values.name}: ${values.status} · ${values.line}\n→ ${file}` };
}

async function report(values) {
  const run = runOf(values);
  const { tasks, title: runTitle } = reportTasks(run, values);
  const dir = path.join(run, 'evidence');
  const evidence = fs.existsSync(dir) ? fs.readdirSync(dir).filter((file) => file.endsWith('.json')).sort()
    .map((file) => ({ ...JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')), file })) : [];
  const rows = reportRows(tasks, evidence);
  const title = values.title ?? runTitle ?? 'Object build';
  const { buildXlsx } = await import(pathToFileURL(path.join(PLUGIN, 'skills', 'app-test-author', 'scripts', 'sheet-xlsx.mjs')).href);
  fs.writeFileSync(path.join(run, 'report.xlsx'), buildXlsx({ columns: [...REPORT_COLUMNS], rows: sheetRows(rows), widths: { Name: 30, Evidence: 70 }, sheetName: 'Report' }));
  fs.writeFileSync(path.join(run, 'report.md'), reportMarkdown(rows, { title }));
  fs.writeFileSync(path.join(run, 'other-tenant.md'), otherTenantSteps(rows, { title }));
  const unproven = rows.filter((row) => !['pass', 'read-check', 'parked'].includes(row.status));
  return { data: { rows, files: ['report.xlsx', 'report.md', 'other-tenant.md'].map((file) => path.join(run, file)) },
    text: `${rows.length} items, ${rows.length - unproven.length} proven or parked${unproven.length ? `; not proven: ${unproven.map((row) => `${row.name} (${row.status})`).join(', ')}` : ''}\n→ ${path.join(run, 'report.xlsx')}` };
}

/** The automations and apps linked to the other solutions that hold each object, by find_entity_solutions and get_solution. */
async function relatedOf(objects, { solutionTools, thisSolution, inSolution, failures }) {
  const automations = new Map();
  const apps = [];
  const solutions = new Set();
  for (const object of objects) {
    try {
      const holders = (await solutionTools.call('find_entity_solutions', { kind: 'object', id: object.id }))?.direct ?? [];
      for (const holder of holders.filter((item) => item.id !== thisSolution)) {
        solutions.add(holder.name ?? holder.id);
        const assets = (await solutionTools.call('get_solution', { id: holder.id }))?.assets ?? [];
        for (const asset of assets.map((item) => item.properties ?? {})) {
          if (inSolution.has(asset.asset_id)) continue;
          if (asset.asset_class === 'WORKFLOW_DEFINITION') automations.set(asset.asset_id, holder.name ?? holder.id);
          if (asset.asset_class === 'e_interface' && !apps.some((app) => app.id === asset.asset_id)) apps.push({ id: asset.asset_id, name: asset.asset_id, solution: holder.name ?? holder.id, inSolution: false });
        }
      }
    } catch (error) { failures.push({ what: `the other solutions that hold ${object.name ?? object.id}`, error: error.message }); }
  }
  return { automations, apps, solutions: [...solutions] };
}

// The source a code app's data use lives in: its own code, never a build or a package.
const SOURCE_FILE = /\.(?:[cm]?[jt]sx?|json)$/u;
const SKIPPED_DIR = new Set(['node_modules', 'dist', 'build', '.git', '.vite']);

/** Every source file under a code app's checkout, with its text: { file (relative), text }. */
function sourceFiles(root) {
  const files = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) { if (!SKIPPED_DIR.has(entry.name)) walk(path.join(dir, entry.name)); continue; }
      if (SOURCE_FILE.test(entry.name)) files.push({ file: path.relative(root, path.join(dir, entry.name)), text: fs.readFileSync(path.join(dir, entry.name), 'utf8') });
    }
  };
  if (fs.existsSync(root)) walk(root);
  return files;
}

/** Pure: each line of the files that names the object, as "<file>:<line>". */
function sourceMentions(files, objectId) {
  return files.flatMap(({ file, text }) => text.split('\n').map((line, index) => (line.includes(objectId) ? `${file}:${index + 1}` : null)).filter(Boolean));
}

/** The code apps among the apps, each with its source pulled into the solution folder (get_branch_codebase). */
async function codeAppsOf(apps, { codeTools, cwd, failures }) {
  const found = [];
  for (const app of apps) {
    let record;
    try { record = await codeTools.call('get_code_app', { appId: app.id }); } catch { continue; } // a no-code app is not a code app
    if (record?.interfaceRecord?.mode !== 'code') continue;
    try {
      const pulled = await codeTools.call('get_branch_codebase', { appId: app.id, branch: record.defaultBranch ?? 'main' });
      // The checkout is in the solution folder, and localPath is relative to it.
      found.push({ ...app, name: record.name ?? app.name, files: sourceFiles(path.resolve(cwd, pulled.localPath)) });
    } catch (error) { failures.push({ what: `the source of code app ${record.name ?? app.id}`, error: error.message }); }
  }
  return found;
}

/**
 * The piece of a build run that a folder is: <run>/<piece>, with <run>/scope.json naming the piece. Null for any
 * other folder.
 */
export function pieceOf(folder) {
  const run = path.dirname(path.resolve(folder));
  const piece = path.basename(path.resolve(folder));
  const scopeFile = path.join(run, 'scope.json');
  if (!/^p[1-9]\d*$/u.test(piece) || !fs.existsSync(scopeFile)) return null;
  try {
    const scope = JSON.parse(fs.readFileSync(scopeFile, 'utf8'));
    return scope.pieces?.[piece] ? { run, piece, name: scope.pieces[piece].name ?? null } : null;
  } catch { return null; }
}

// --run is a build run's piece folder (<run>/<piece>).
function runOf(values) {
  if (!values.run) throw usage('--run <piece folder> is required');
  if (!pieceOf(values.run)) throw usage(`${values.run} is not a piece folder: --run is <run>/<piece>, with <run>/scope.json naming the piece`);
  fs.mkdirSync(values.run, { recursive: true });
  return values.run;
}

/** The plan tasks a report covers: every task of the piece's own plan. */
function reportTasks(run, values) {
  const session = values.session ?? process.env.CLAUDE_CODE_SESSION_ID;
  const readPlan = (planId) => {
    const plan = uaJson(['plan', 'get', planId], { cwd: values.solution, session });
    if (plan.error) throw new Error(`plan get ${planId}: ${plan.error.message}`);
    return plan.tasks ?? [];
  };
  const piece = pieceOf(run);
  // Each piece saves its own plan at its approve, so every task of it is this piece's.
  const planFile = path.join(run, 'plan.json');
  if (!fs.existsSync(planFile)) throw usage(`no plan yet: ${planFile} names this piece's plan once its approve saved it`);
  const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'));
  return { tasks: readPlan(plan.plan ?? plan.planId ?? plan.id), title: piece.name };
}

const COMMANDS = { file: fileFacts, snapshot, compare, count, diff, dependents, proof, report };

export async function main(argv) {
  const [command, ...rest] = argv;
  const { values, positionals } = parseArgs({ args: rest, allowPositionals: true, options: {
    object: { type: 'string', multiple: true }, run: { type: 'string' }, source: { type: 'string' }, key: { type: 'string' },
    expect: { type: 'string' }, where: { type: 'string', multiple: true },
    map: { type: 'string', multiple: true }, tag: { type: 'string', multiple: true }, word: { type: 'string', multiple: true }, after: { type: 'boolean' }, session: { type: 'string' },
    kind: { type: 'string' }, id: { type: 'string' }, name: { type: 'string' }, status: { type: 'string' }, line: { type: 'string' },
    'run-id': { type: 'string' }, version: { type: 'string' }, title: { type: 'string' },
    planned: { type: 'string' }, 'keep-extra': { type: 'boolean' }, solution: { type: 'string', default: process.cwd() },
    json: { type: 'boolean' }, help: { type: 'boolean' } } });
  if (!COMMANDS[command] || values.help) {
    return { text: COMMANDS[command] ? HELP[command] : `Usage: node object-loop.mjs <command> [flags] [--json]\n\n${Object.values(HELP).join('\n\n')}`, exit: COMMANDS[command] || command === '--help' || values.help ? 0 : 2, json: false };
  }
  return { ...(await COMMANDS[command](values, positionals)), json: values.json };
}

if (import.meta.url === `file://${fs.realpathSync(process.argv[1] ?? '')}`) {
  main(process.argv.slice(2)).then((result) => {
    console.log(result.json ? JSON.stringify(result.data, null, 2) : result.text);
    process.exitCode = result.exit ?? 0;
  }).catch((error) => {
    console.error(error.message);
    process.exitCode = error instanceof UsageError ? 2 : 1;
  });
}
