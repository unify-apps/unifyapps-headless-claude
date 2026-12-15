#!/usr/bin/env node
// rule-check.mjs runs the rulebook's automated checks over one cached app and prints JSON.
//   node rule-check.mjs --app-id <id> [--pages <id,…>] [--session <id> | --home <folder>] [--out <file>]
//   node rule-check.mjs --fixture <file> [--out <file>]
// The builder gate adds a baseline taken before the first write and the ids it wrote:
//   node rule-check.mjs --app-id <id> --pages <id> --baseline <file> --touched <id,…>
// `--baseline` on its own is the one page the builder created (`--pages` names it): everything on
// that page counts as its own work, an app-wide data source excepted, since it pre-dates the page.
// `--touched` replaces that count rather than adding to it, so a builder that created an app-wide
// source passes its id along with every id on the page.
// A fixture is `{ interface, pages: [{ page, dataSources, appDataSources }] }`.
// Exit 0: every check ran on every page asked for (and the gate passed). Exit 1: the gate found
// a new P0 or P1 on something it touched; this wins over 2. Exit 2: a check threw, a page could
// not be read (stale, missing, not of this app), or the app could not be read at all. A page that
// could not be read is named on stderr with the read that refreshes it, since stdout holds only
// the JSON report and `--out` sends that to a file.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHECKS } from './checks.mjs';
import { appModel, readApp } from './config-read.mjs';
import { mobileAudit } from './mobile-audit.mjs';
import { homeForCwd } from '../../../scripts/folder/session-registry.mjs';
import { approveFolder } from '../../../scripts/lib/session-paths.mjs';

const RULES_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'rules.json');
const BLOCKING = new Set(['P0', 'P1']);

/** `loadRulebook() → { rules: Map<id, rule>, areas }` from the generated rules.json. */
export function loadRulebook() {
  const { rules, areas } = JSON.parse(fs.readFileSync(RULES_FILE, 'utf8'));
  return { rules: new Map(rules.map(rule => [rule.id, rule])), areas };
}

export const loadRules = () => loadRulebook().rules;

/** A rule for `both` applies to every app; `web` and `mobile` only to that app type. */
export function appliesTo(rule, appType) {
  if (rule.app === 'both') return true;
  return rule.app === (appType === 'MOBILE' ? 'mobile' : 'web');
}

export const findingKey = item => `${item.rule ?? item.title}|${item.page?.id ?? 'app'}|${item.target?.id ?? ''}`;

/** A check's `{ target, evidence, confidence?, severity?, fix? }` as a finding; the rule sets the rest. */
export function finding(rule, page, found) {
  return {
    rule: rule.id,
    title: rule.rule,
    area: rule.area,
    severity: found.severity ?? rule.sev,
    page: page ? { id: page.id, name: page.name } : found.page ?? null,
    target: found.target,
    evidence: found.evidence,
    fix: found.fix ?? null,
    confidence: found.confidence ?? 'high',
  };
}

/**
 * `runChecks(app, { rules, checks, pageIds }) → { checked, findings, errors }`. Each check runs
 * on its own: one that throws is listed in `errors` and the rest still run. A check whose rule
 * is not in the rulebook (left out, or for the other app type) does not run. `pageIds` limits
 * the page checks; app checks always see every page the app model holds.
 */
export function runChecks(app, { rules = loadRules(), checks = CHECKS, pageIds = null } = {}) {
  const pages = pageIds ? app.pages.filter(page => pageIds.includes(page.id)) : app.pages;
  const checked = [];
  const findings = [];
  const errors = [];
  for (const check of checks) {
    const rule = rules.get(check.id);
    if (!rule || !appliesTo(rule, app.type)) continue;
    checked.push(check.id);
    const targets = check.scope === 'app' ? [null] : pages;
    for (const page of targets) {
      try {
        const found = check.scope === 'app' ? check.run(app) : check.run(page, app);
        for (const item of found) findings.push(finding(rule, page, item));
      } catch (error) {
        errors.push({ rule: check.id, page: page?.id ?? null, message: error?.message ?? String(error) });
      }
    }
  }
  return { checked, findings, errors };
}

/** Every automated check over the app: rule-check's own, and on a MOBILE app the page audit too. */
export async function checkApp(app, { rules = loadRules(), pageIds = null } = {}) {
  const own = runChecks(app, { rules, pageIds });
  const audit = await mobileAudit(app, rules, pageIds);
  const audited = audit.hits.map(hit => finding(hit.rule, hit.page, hit.found));
  return { checked: [...own.checked, ...audit.checked], findings: [...own.findings, ...audited], errors: [...own.errors, ...audit.errors] };
}

/**
 * The builder gate: P0 and P1 findings on something the builder wrote (`touched` ids of blocks,
 * data sources, variables or functions) that the baseline before its first write did not have.
 */
export function gate(baseline, current, touched) {
  const before = new Set((baseline?.findings ?? []).map(findingKey));
  const wrote = new Set(touched);
  const blocking = current.findings.filter(item => BLOCKING.has(item.severity) && wrote.has(item.target?.id) && !before.has(findingKey(item)));
  return { pass: blocking.length === 0, blocking };
}

/**
 * Every id on the page checked: the page itself, its blocks, its own data sources, its variables
 * and its functions. What the gate counts as the builder's work when it is given a baseline and no
 * `--touched` — the page the task created. An app-wide data source is left out: it pre-dates the
 * page, and a created page has no baseline to filter its findings out by.
 */
export function pageOwnIds(app) {
  const ids = [];
  for (const page of app.pages) {
    ids.push(page.id, ...page.walk.order, ...page.dataSources.map(source => source.id), ...Object.keys(page.variables), ...Object.keys(page.functions));
  }
  return ids.filter(Boolean);
}

/**
 * What to run when a page could not be checked, by what stopped it. A page marked stale is a write
 * this session has not read back, and the read that saves the page clears that mark. A page the
 * cache does not hold needs a whole-solution refresh, and one that is not of this app is a wrong
 * page id. A cached record the page model could not read is neither: no read fixes it, so it is
 * named with what threw.
 */
export function skippedAdvice(appId, skipped) {
  const kindOf = entry => {
    const reason = String(entry.reason);
    if (reason.startsWith('stale')) return 'stale';
    if (reason.startsWith('miss') || reason === 'not a page of this app') return 'absent';
    return 'broken';
  };
  const of = kind => skipped.filter(entry => kindOf(entry) === kind);
  return [
    `${skipped.length} page(s) could not be checked, so this run proves nothing:`,
    ...skipped.map(entry => `  ${entry.pageId ?? 'a page with no id'}: ${entry.reason}`),
    ...(of('stale').length ? ['Read each stale page back with the CLI, then run again:', ...of('stale').map(entry => `  entity context page ${entry.pageId} --app-id ${appId} --save`)] : []),
    ...(of('absent').length ? ['A page the cache does not hold needs `solution refresh --json` first; a page that is not of this app is a wrong page id.'] : []),
    ...(of('broken').length ? ['The cached record of a page above is not one this script can read, which no refresh changes: fix what it names, or check it by hand.'] : []),
    '',
  ].join('\n');
}

function parseArgs(argv) {
  const args = { appId: null, pages: null, home: null, session: null, fixture: null, out: null, baseline: null, touched: null };
  const list = value => String(value ?? '').split(',').map(item => item.trim()).filter(Boolean);
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const next = () => argv[(index += 1)];
    if (arg === '--app-id') args.appId = next();
    else if (arg === '--pages') args.pages = list(next());
    else if (arg === '--home') args.home = next();
    else if (arg === '--session') args.session = next();
    else if (arg === '--fixture') args.fixture = next();
    else if (arg === '--out') args.out = next();
    else if (arg === '--baseline') args.baseline = next();
    else if (arg === '--touched') args.touched = list(next());
    else throw new Error(`unknown argument ${arg}`);
  }
  return args;
}

function loadApp(args) {
  if (args.fixture) {
    const fixture = JSON.parse(fs.readFileSync(path.resolve(args.fixture), 'utf8'));
    return appModel(fixture.interface, fixture.pages ?? []);
  }
  if (!args.appId) throw new Error('--app-id <interfaceId> or --fixture <file> is required');
  const home = args.home ? approveFolder(args.home) : homeForCwd(process.cwd(), args.session ?? process.env.CLAUDE_CODE_SESSION_ID)?.home;
  if (!home) throw new Error('No UnifyApps Headless solution folder here; run from one, or pass --home.');
  return readApp(home, args.appId, { pageIds: args.pages });
}

async function main() {
  let exitCode = 0;
  try {
    const args = parseArgs(process.argv.slice(2));
    const app = loadApp(args);
    const result = await checkApp(app);
    const report = {
      app: { id: app.id, name: app.name, type: app.type },
      pages: app.pages.map(page => ({ id: page.id, name: page.name, counts: page.counts })),
      skipped: app.skipped,
      ...result,
    };
    if (args.baseline) {
      // A page the task creates has no `before` run, so everything on it is the builder's. The
      // gate takes the whole page rather than refusing the run, which is what the build skills
      // tell a builder of a new page to do. One page only: over a whole app it would hand the
      // builder every page's own old problems as its new work.
      if (!args.touched && app.pages.length > 1) throw new Error(`--baseline with no --touched gates one page, and this run checked ${app.pages.length}: name the page with --pages <id>, or list the ids you wrote with --touched`);
      const touched = args.touched ?? pageOwnIds(app);
      const baselineFile = path.resolve(args.baseline);
      const read = fs.existsSync(baselineFile);
      report.gate = {
        touched: args.touched ? 'the ids given' : 'everything on the page',
        // A path that holds no file is the created page's own `before`, which never ran. Said in
        // the report, so a wrong path cannot look like a page that had no problems before.
        baseline: read ? baselineFile : 'none',
        ...gate(read ? JSON.parse(fs.readFileSync(baselineFile, 'utf8')) : null, result, touched),
      };
    }
    if (result.errors.length || app.skipped.length || !app.pages.length) exitCode = 2;
    if (report.gate && !report.gate.pass) exitCode = 1;
    const text = `${JSON.stringify(report, null, 2)}\n`;
    if (args.out) {
      fs.mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });
      fs.writeFileSync(path.resolve(args.out), text);
    }
    else process.stdout.write(text);
    // The report is JSON on stdout, or a file. Neither is read when a run exits 2, so the reason
    // and the read that fixes it are said in words.
    if (app.skipped.length) process.stderr.write(skippedAdvice(app.id, app.skipped));
    if (!app.pages.length && !app.skipped.length) process.stderr.write('No page was checked, so this run proves nothing. Name the page with --pages <id>.\n');
    if (args.out && exitCode !== 0) process.stderr.write(`The report is ${path.resolve(args.out)}.\n`);
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    exitCode = 2;
  }
  process.exitCode = exitCode;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
