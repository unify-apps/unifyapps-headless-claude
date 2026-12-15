// A source file of rows (CSV, Excel or JSON) and an object's stored rows: what the file holds, which
// column is its key, and how the two compare by that key. Pure: the CLI reads the files and the tenant.
import path from 'node:path';
import { readXlsx } from './xlsx-read.mjs';

/** Pure: CSV text as rows of strings. Quoted fields may hold commas, quotes ("") and line breaks. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const source = String(text).replace(/^﻿/u, '');
  for (let at = 0; at < source.length; at += 1) {
    const char = source[at];
    if (quoted) {
      if (char === '"' && source[at + 1] === '"') { field += '"'; at += 1; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') { row.push(field); field = ''; }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[at + 1] === '\n') at += 1;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += char;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  // A blank line (often the last one) is not a row.
  return rows.filter((cells) => cells.some((cell) => cell.trim() !== ''));
}

/**
 * Pure: header and data rows as { columns, rows, repeated }. A repeated column name keeps its first
 * column and the next ones become "<name> (2)", "<name> (3)", so no value is lost and the repeat is named.
 */
export function tableOf(grid) {
  const [header = [], ...body] = grid;
  const seen = new Map();
  const repeated = new Set();
  const columns = header.map((raw, index) => {
    const name = String(raw ?? '').trim() || `column ${index + 1}`;
    const count = (seen.get(name.toLowerCase()) ?? 0) + 1;
    seen.set(name.toLowerCase(), count);
    if (count > 1) repeated.add(name);
    return count > 1 ? `${name} (${count})` : name;
  });
  const rows = body.map((cells) => Object.fromEntries(columns.map((column, index) => [column, String(cells[index] ?? '').trim()])));
  return { columns, rows, repeated: [...repeated] };
}

/** Pure: a file's bytes as { columns, rows, repeated }, by its extension (.csv, .xlsx, .json). */
export function readSource(file, bytes) {
  const extension = path.extname(file).toLowerCase();
  if (extension === '.csv') return tableOf(parseCsv(bytes.toString('utf8')));
  if (extension === '.xlsx') return tableOf(readXlsx(bytes));
  if (extension === '.json') {
    const parsed = JSON.parse(bytes.toString('utf8'));
    const list = Array.isArray(parsed) ? parsed : parsed.rows ?? parsed.records ?? [];
    const columns = [...new Set(list.flatMap((item) => Object.keys(item.properties ?? item)))];
    return { columns, rows: list.map((item) => Object.fromEntries(columns.map((column) => [column, valueText((item.properties ?? item)[column])]))), repeated: [] };
  }
  throw new Error(`${path.basename(file)}: only .csv, .xlsx and .json files are read; save it as one of them`);
}

/** Pure: a value as the text a compare sees: numbers without trailing zeros, true/false, '' for empty. */
export function valueText(value) {
  if (value == null) return '';
  if (typeof value === 'object') return JSON.stringify(value);
  const text = String(value).trim();
  if (text !== '' && /^-?\d+(\.\d+)?$/u.test(text)) return String(Number(text));
  if (/^(true|false)$/iu.test(text)) return text.toLowerCase();
  return text;
}

/** Pure: a column or field name reduced to letters and digits, so "First Name" meets first_name. */
export const plainName = (name) => String(name ?? '').toLowerCase().replace(/[^a-z0-9]+/gu, '');

/** Pure: the columns every row leaves empty. */
export function emptyColumns({ columns, rows }) {
  return rows.length ? columns.filter((column) => rows.every((row) => row[column] === '')) : [];
}

// Column names that usually hold a row's own key, tried before any other column.
const KEY_WORDS = /^(id|key|code|email|number|no|sku|ref|reference)$|(_| |^)(id|key|code|email|number|no|sku)$/iu;

/** Pure: the column whose values are all present and all different, a key-like name first; null when none is. */
export function likelyKey({ columns, rows }) {
  const unique = columns.filter((column) => {
    const values = rows.map((row) => row[column]);
    return values.every((value) => value !== '') && new Set(values.map((value) => value.toLowerCase())).size === values.length;
  });
  return unique.find((column) => KEY_WORDS.test(column)) ?? unique[0] ?? null;
}

/** Pure: each column matched to an object field by its plain name: { map: { column → field }, unmatched }. */
export function matchColumns(columns, fields) {
  const byPlain = new Map(fields.map((field) => [plainName(field), field]));
  const map = {};
  const unmatched = [];
  for (const column of columns) {
    const field = byPlain.get(plainName(column));
    if (field) map[column] = field; else unmatched.push(column);
  }
  return { map, unmatched };
}

// What a value must look like to fit a field's type: the rows that do not are named before anything is written.
const FITS = {
  number: (value) => /^-?\d+(\.\d+)?$/u.test(value),
  integer: (value) => /^-?\d+$/u.test(value),
  boolean: (value) => /^(true|false|yes|no|0|1)$/iu.test(value),
  date: (value) => !Number.isNaN(Date.parse(value)),
};

/** Pure: per column, how many values do not fit its field's type (fieldDefinitions from get_objects). */
export function typeMismatches({ rows }, map, fieldDefinitions = {}) {
  const found = [];
  for (const [column, field] of Object.entries(map)) {
    const schema = fieldDefinitions[field]?.schema ?? {};
    const kind = /date/u.test(schema.format ?? '') ? 'date' : schema.type;
    const fits = FITS[kind];
    if (!fits) continue;
    const bad = rows.filter((row) => row[column] !== '' && !fits(row[column])).length;
    if (bad) found.push({ column, field, type: kind, count: bad });
  }
  return found;
}

/**
 * Pure: the file's rows against the stored rows, by key. `key` is the source column; `keyField` the object
 * field it maps to; `map` every other column's field. A stored row's values are its `properties`.
 * Answers counts and lists: matched (same key, every mapped value equal), differ, onlyInFile, onlyOnTenant,
 * and the keys repeated on either side, which are left out of the compare and named.
 */
export function compareRows({ source, tenantRows, key, keyField = key, map }) {
  const keyText = (value) => valueText(value).toLowerCase();
  const group = (list, keyOf) => {
    const byKey = new Map();
    for (const item of list) {
      const value = keyOf(item);
      if (value === '') continue;
      byKey.set(value, [...(byKey.get(value) ?? []), item]);
    }
    return byKey;
  };
  const fileByKey = group(source.rows, (row) => keyText(row[key]));
  const tenantByKey = group(tenantRows, (record) => keyText((record.properties ?? record)[keyField]));
  const repeatedInFile = [...fileByKey].filter(([, list]) => list.length > 1).map(([value]) => value);
  const repeatedOnTenant = [...tenantByKey].filter(([, list]) => list.length > 1).map(([value]) => value);
  const differ = [];
  const onlyInFile = [];
  let matched = 0;
  for (const [value, [row]] of fileByKey) {
    if (repeatedInFile.includes(value) || repeatedOnTenant.includes(value)) continue;
    const record = tenantByKey.get(value)?.[0];
    if (!record) { onlyInFile.push(value); continue; }
    const properties = record.properties ?? record;
    const fields = Object.entries(map)
      .filter(([column, field]) => column !== key && valueText(row[column]) !== valueText(properties[field]))
      .map(([column, field]) => ({ field, file: row[column], tenant: properties[field] ?? null }));
    if (fields.length) differ.push({ key: value, fields }); else matched += 1;
  }
  const onlyOnTenant = [...tenantByKey.keys()].filter((value) => !fileByKey.has(value));
  return { inFile: source.rows.length, onTenant: tenantRows.length, matched, differ, onlyInFile, onlyOnTenant, repeatedInFile, repeatedOnTenant };
}

/** Pure: the one line a person reads: "40 of 40 match", then what does not. */
export function compareLine(result) {
  const parts = [`${result.matched} of ${result.inFile} match`];
  if (result.differ.length) parts.push(`${result.differ.length} differ`);
  if (result.onlyInFile.length) parts.push(`${result.onlyInFile.length} only in the file`);
  if (result.onlyOnTenant.length) parts.push(`${result.onlyOnTenant.length} only on the tenant`);
  if (result.repeatedInFile.length || result.repeatedOnTenant.length) parts.push(`${result.repeatedInFile.length + result.repeatedOnTenant.length} keys repeated`);
  if (result.onTenant !== result.inFile) parts.push(`${result.onTenant} rows on the tenant`);
  return parts.join(' · ');
}

/**
 * Pure: one `--where <field>=<value>` as a get_records filter, or null when it has no `=` after a field name.
 * `<field>=` with nothing after it counts the rows that have no value for the field.
 */
export function whereFilter(clause) {
  const at = clause.indexOf('=');
  if (at < 1) return null;
  const field = clause.slice(0, at).trim();
  const value = clause.slice(at + 1);
  return value === '' ? { field, op: 'MISSING' } : { field, op: 'EQUAL', values: [value] };
}
