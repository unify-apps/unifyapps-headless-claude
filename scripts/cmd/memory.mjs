import fs from 'node:fs';
import { UaError } from '../lib/contracts.mjs';
import { parseMemory, parsePlan, renderMemory as formatMemory } from '../lib/formats.mjs';
import { readRecord, cacheRecords, renderMemory } from '../folder/local.mjs';
import { refreshCurrent } from '../folder/solution-sync.mjs';

// Solution memory is written when the person explicitly asks to remember
// something, and also automatically at plan finish, when the routing skill
// judges a decision, correction, error or tenant fact is worth keeping.
// Both paths write through this one `remember` command.
const SECTIONS = ['decisions', 'corrections', 'errors', 'notes'];
const required = (value, label) => {
  if (typeof value !== 'string' || !value.trim()) throw new UaError('USAGE', `${label} is required.`);
  return value.trim();
};
const ownSolution = ctx => {
  const record = readRecord(ctx.home, 'solution');
  if (!record || record.id !== ctx.state?.solutionId || record.entityType !== 'e_solution') throw new UaError('NOT_STARTED');
  return record;
};
const lineCount = text => String(text ?? '').trimEnd().split(/\r?\n/u).length;
const resultFor = text => ({ lines: lineCount(text), overCap: lineCount(text) > 500 });
// A caller that copies a stored line's shape (as `memory get` shows it) sends
// the date and label too; they are added here, so a copy of them is dropped.
const ownPrefix = (label, text) => {
  const dated = /^\d{4}-\d{2}-\d{2} — /u.exec(text);
  return dated && text.slice(dated[0].length).startsWith(`${label} — `) ? text.slice(dated[0].length + label.length + 3) : text;
};
const stamp = (at, label, text) => `${String(at ?? new Date().toISOString()).slice(0, 10)} — ${label} — ${ownPrefix(label, String(text).replace(/\r?\n/gu, ' '))}`;
// The bare fact a stored line states: the date and the label are dropped, so
// both a bare text and a line copied from `memory get` name the same line.
const bareLine = text => {
  const dated = /^\d{4}-\d{2}-\d{2} — /u.exec(text);
  if (!dated) return text;
  const rest = text.slice(dated[0].length);
  const label = /^.*? — /u.exec(rest);
  return label ? rest.slice(label[0].length) : rest;
};

function planTitle(ctx, planId) {
  const record = readRecord(ctx.home, 'plan', planId);
  if (!record || record.properties?.solutionId !== ctx.state.solutionId) throw new UaError('NOT_FOUND', 'That plan is outside this solution.');
  try { return parsePlan(record.properties.plan).meta.title || planId; }
  catch { return planId; }
}

export async function run(command, args = [], flags = {}, ctx = {}) {
  if (command === 'remember') {
    ownSolution(ctx);
    const section = required(args[0], 'Memory section').toLowerCase();
    if (!SECTIONS.includes(section)) throw new UaError('USAGE', `Memory section must be one of: ${SECTIONS.join(', ')}.`);
    const text = required(args[1], 'Memory text');
    await refreshCurrent(ctx);
    const label = flags.plan === undefined ? 'session' : planTitle(ctx, required(flags.plan, 'Plan ID'));
    const line = stamp(new Date().toISOString(), label, text);
    const suffix = line.slice(10);
    let duplicate = false;
    const updated = await ctx.service.readMergeWrite('e_solution', ctx.state.solutionId, (properties, current) => {
      if (current.id !== ctx.state.solutionId) throw new UaError('NOT_STARTED');
      const sections = parseMemory(properties.memory);
      duplicate = sections[section].some(existing => existing.endsWith(suffix));
      if (duplicate) return {};
      sections[section].push(line);
      return { memory: formatMemory(sections) };
    });
    if (updated.id !== ctx.state.solutionId) throw new UaError('NOT_STARTED');
    cacheRecords(ctx.home, { solution: updated }); renderMemory(ctx.home, updated);
    return { data: { section, line, duplicate, ...resultFor(updated.properties.memory) },
      message: duplicate ? 'Already in solution memory.' : 'Saved to solution memory.' };
  }
  if (command === 'forget') {
    ownSolution(ctx);
    const section = required(args[0], 'Memory section').toLowerCase();
    if (!SECTIONS.includes(section)) throw new UaError('USAGE', `Memory section must be one of: ${SECTIONS.join(', ')}.`);
    const text = bareLine(required(args[1], 'Memory text').replace(/\r?\n/gu, ' '));
    await refreshCurrent(ctx);
    // A line that is not there is answered without a write, so a forget that
    // matches nothing never moves the record's version.
    const held = await ctx.service.get('e_solution', ctx.state.solutionId);
    if (held.id !== ctx.state.solutionId) throw new UaError('NOT_STARTED');
    if (!parseMemory(held.properties.memory)[section].some(line => bareLine(line) === text)) {
      return { data: { section, line: text, removed: 0, ...resultFor(held.properties.memory) }, message: 'That line is not in solution memory.' };
    }
    let removed = 0;
    const updated = await ctx.service.readMergeWrite('e_solution', ctx.state.solutionId, (properties, current) => {
      if (current.id !== ctx.state.solutionId) throw new UaError('NOT_STARTED');
      const sections = parseMemory(properties.memory);
      const kept = sections[section].filter(line => bareLine(line) !== text);
      removed = sections[section].length - kept.length;
      if (!removed) return {};
      sections[section] = kept;
      return { memory: formatMemory(sections) };
    });
    if (updated.id !== ctx.state.solutionId) throw new UaError('NOT_STARTED');
    if (removed) { cacheRecords(ctx.home, { solution: updated }); renderMemory(ctx.home, updated); }
    return { data: { section, line: text, removed, ...resultFor(updated.properties.memory) },
      message: removed ? (removed === 1 ? 'Removed from solution memory.' : `Removed ${removed} lines from solution memory.`) : 'That line is not in solution memory.' };
  }
  if (command === 'get') {
    const record = ownSolution(ctx);
    const sections = parseMemory(record.properties.memory);
    return { data: { ...sections, ...resultFor(record.properties.memory) }, message: 'Solution memory.' };
  }
  if (command === 'consolidate') {
    ownSolution(ctx);
    const file = required(flags.file, 'Consolidation file');
    let sections;
    try { sections = JSON.parse(fs.readFileSync(file, 'utf8')); }
    catch { throw new UaError('USAGE', 'Consolidation file must contain JSON.'); }
    for (const name of SECTIONS) {
      if (!Array.isArray(sections?.[name]) || sections[name].some(item => typeof item !== 'string')) throw new UaError('USAGE', `Consolidation needs a ${name} string array.`);
    }
    await refreshCurrent(ctx);
    const updated = await ctx.service.readMergeWrite('e_solution', ctx.state.solutionId, (_, current) => {
      if (current.id !== ctx.state.solutionId) throw new UaError('NOT_STARTED');
      return { memory: formatMemory(sections) };
    });
    if (updated.id !== ctx.state.solutionId) throw new UaError('NOT_STARTED');
    cacheRecords(ctx.home, { solution: updated }); renderMemory(ctx.home, updated);
    return { data: resultFor(updated.properties.memory), message: 'Solution memory consolidated.' };
  }
  throw new UaError('USAGE', `Unknown memory command: ${command}.`);
}
