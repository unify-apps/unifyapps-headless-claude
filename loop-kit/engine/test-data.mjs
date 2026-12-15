#!/usr/bin/env node
// test-data: the records a build run's builders made to see their own work, and the cleanup the finish offers.
//
//   node test-data.mjs --run <dir> --test-rows [--log] [--json]   every record a builder noted it made to see its
//                                                                 work (its `test row:` or `test record:` notes, in
//                                                                 each piece's plan), and with --log each one not yet
//                                                                 in the run's undo log added, so cleanup deletes it
//   node test-data.mjs --run <dir> --offer-cleanup [--json]       the builders' test rows logged as --log does, then
//                                                                 every change the undo log holds written to
//                                                                 <run>/leftovers.json as offered: the finish gate
//                                                                 lets the run finish, and the person decides
//
// It writes only the run's undo log and <run>/leftovers.json, and never calls the tenant.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { solutionDir } from '../run/paths.mjs';
import { addEntry, entriesOf } from '../run/data-undo.mjs';
import { localPlanTasks } from './steps.mjs';

const readIfThere = (file) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null);

// A builder lists each record it made to see its work with data as a note: `test row: <object id> <record id> <name>`
// from a page builder, `test record: …` from an automation builder. Bullets and backticks around it are allowed.
const TEST_ROW = /^\W*test (?:row|record):\s*(\S+)\s+(\S+)(?:\s+(.*\S))?\s*$/iu;

/**
 * Every test row the builders noted, once each, from the done tasks' results (and the notes kept on a task that
 * failed) in each piece's plan's local copy: `[{ piece, task, object, record, name }]`. A live run's page builder
 * wrote its rows in `readBack` rather than `notes`, so both are read.
 */
export function readTestRows(runDir, { solution = solutionDir(null, runDir) } = {}) {
  const scope = readIfThere(path.join(runDir, 'scope.json'));
  const rows = [];
  const seen = new Set();
  for (const piece of Object.keys(scope?.pieces ?? {})) {
    const planId = readIfThere(path.join(runDir, piece, 'plan.json'))?.plan;
    for (const task of (planId ? localPlanTasks(solution, planId) : null) ?? []) {
      const listOf = (value) => (Array.isArray(value) ? value : []);
      const notes = [...listOf(task.result?.notes), ...listOf(task.result?.readBack), ...listOf(task.builderNotes)];
      for (const note of notes) {
        const match = TEST_ROW.exec(String(note).replace(/`/gu, ''));
        if (!match || seen.has(`${match[1]} ${match[2]}`)) continue;
        seen.add(`${match[1]} ${match[2]}`);
        rows.push({ piece, task: task.id, object: match[1], record: match[2], name: match[3] ?? '' });
      }
    }
  }
  return rows;
}

/**
 * Adds each test row the undo log does not name yet as a record the run created, so cleanup deletes it with the
 * run's one delete question. Answers every row with `logged` true (added now) or false (it was there already).
 */
export function logTestRows(runDir, rows) {
  const logged = new Set(entriesOf(runDir).filter((entry) => entry.op === 'create').map((entry) => `${entry.object} ${entry.record}`));
  return rows.map((row) => {
    if (logged.has(`${row.object} ${row.record}`)) return { ...row, logged: false };
    addEntry(runDir, { op: 'create', object: row.object, record: row.record, job: `${row.piece}.build`, note: row.name || null });
    return { ...row, logged: true };
  });
}

/**
 * Offers the cleanup instead of running it: logs the builders' test rows, then writes every open change of the undo
 * log to `leftovers.json`. A record the run made is marked `offered`, which the finish gate accepts: the person says
 * whether to delete it, and until then the log keeps it. A value a check changed on a real record is not offered: the
 * gate still holds the run until cleanup puts it back. Answers the rows it logged and the entries it wrote.
 */
export function offerCleanup(runDir) {
  const rows = logTestRows(runDir, readTestRows(runDir));
  const offered = entriesOf(runDir).filter((entry) => entry.status === 'pending').map((entry) => ({
    what: `${entry.object} ${entry.record}: ${entry.op === 'create' ? 'created' : entry.op === 'delete' ? 'deleted' : `${entry.field} changed`}${entry.note ? ` (${String(entry.note).split(' (')[0]})` : ''}`,
    entry: entry.id,
    ...(entry.op === 'create' ? { offered: true } : {}),
  }));
  fs.writeFileSync(path.join(runDir, 'leftovers.json'), `${JSON.stringify(offered, null, 2)}\n`);
  return { rows, offered };
}

function offerLines({ offered: entries }) {
  if (!entries.length) return ['nothing to undo: the run left no test data'];
  const offered = entries.filter((item) => item.offered);
  const them = offered.length > 1 ? 'them' : 'it';
  return [
    ...entries.map((item) => (item.offered ? `offered ${item.what}` : `restore ${item.what}: cleanup puts it back before the finish`)),
    ...(offered.length ? [`say     The run added ${offered.length} test row${offered.length > 1 ? 's' : ''} (ZZ_LOOP_ names) to see its work. Say "clean up" to remove ${them}, or keep ${them} as sample data.`] : []),
  ];
}

function testRowLines(rows, log) {
  if (!rows.length) return ['no test rows: no builder noted a record it made'];
  return rows.map((row) => {
    const state = !log ? '' : row.logged ? '  logged' : '  already in the undo log';
    return `row     ${`${row.piece}.${row.task}`.padEnd(8)} ${row.object} ${row.record}${row.name ? ` ${row.name}` : ''}${state}`;
  });
}

const USAGE = 'usage: test-data.mjs --run <dir> --test-rows [--log] [--json] | --run <dir> --offer-cleanup [--json]';
const SWITCHES = { '--test-rows': 'testRows', '--log': 'log', '--offer-cleanup': 'offerCleanup', '--json': 'json' };

function parseArgs(argv) {
  const flags = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (SWITCHES[arg]) flags[SWITCHES[arg]] = true;
    else if (arg === '--run') {
      const value = argv[index + 1];
      if (value === undefined || value.startsWith('--')) throw new Error(`--run needs a value. ${USAGE}`);
      flags.run = value;
      index += 1;
    } else throw new Error(`unknown ${arg.startsWith('--') ? 'flag' : 'word'} ${arg}. ${USAGE}`);
  }
  if (!flags.run) throw new Error(`--run <dir> names the run folder. ${USAGE}`);
  if (Boolean(flags.testRows) === Boolean(flags.offerCleanup)) throw new Error(`one of --test-rows or --offer-cleanup. ${USAGE}`);
  if (flags.log && !flags.testRows) throw new Error(`--log goes with --test-rows. ${USAGE}`);
  return flags;
}

function main(argv) {
  const flags = parseArgs(argv);
  const runDir = path.resolve(flags.run);
  if (flags.testRows) {
    const found = readTestRows(runDir);
    const rows = flags.log ? logTestRows(runDir, found) : found;
    console.log(flags.json ? JSON.stringify(rows) : testRowLines(rows, flags.log).join('\n'));
    return;
  }
  const offer = offerCleanup(runDir);
  console.log(flags.json ? JSON.stringify(offer) : offerLines(offer).join('\n'));
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  try { main(process.argv.slice(2)); } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
