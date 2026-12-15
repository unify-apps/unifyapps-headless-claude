// An object read at Intake against the same object now (get_objects with parts fields, fieldDefinitions,
// picklists and indexes): what changed, and whether anything changed that the plan did not name. Pure.

/** Pure: a field's type as one word: its schema type, with its format when it has one (string/date-time). */
export function fieldType(definition) {
  const schema = definition?.schema ?? definition?.input ?? {};
  return schema.format ? `${schema.type}/${schema.format}` : String(schema.type ?? 'unknown');
}

const fieldsOf = (object) => object?.fields ?? Object.keys(object?.fieldDefinitions ?? {});
const sameJson = (left, right) => JSON.stringify(left ?? null) === JSON.stringify(right ?? null);

/**
 * Pure: the changes from `before` to `after` (each one object from get_objects' `objects`), and the ones
 * outside `planned`, the field names the plan said it changes. A null `before` is a new object: every field
 * is added. Answers { added, removed, retyped, required, picklists, indexes, unplanned }.
 */
export function diffObject(before, after, planned = null) {
  const old = new Set(fieldsOf(before));
  const now = new Set(fieldsOf(after));
  const added = [...now].filter((field) => !old.has(field));
  const removed = [...old].filter((field) => !now.has(field));
  const retyped = [...now].filter((field) => old.has(field))
    .map((field) => ({ field, from: fieldType(before.fieldDefinitions?.[field]), to: fieldType(after.fieldDefinitions?.[field]) }))
    .filter((change) => change.from !== change.to);
  // A field made required, or no longer required, changes which saves the object refuses.
  const wasRequired = new Set(before?.required ?? []);
  const isRequired = new Set(after?.required ?? []);
  const required = before == null ? [] : [...new Set([...wasRequired, ...isRequired])]
    .filter((field) => now.has(field) && wasRequired.has(field) !== isRequired.has(field))
    .map((field) => ({ field, required: isRequired.has(field) }));
  const picklists = [...new Set([...Object.keys(before?.picklists ?? {}), ...Object.keys(after?.picklists ?? {})])]
    .filter((field) => !sameJson(before?.picklists?.[field], after?.picklists?.[field]));
  const indexName = (index) => index.name ?? JSON.stringify(index.fields);
  const oldIndexes = new Map((before?.indexes ?? []).map((index) => [indexName(index), index]));
  const newIndexes = new Map((after?.indexes ?? []).map((index) => [indexName(index), index]));
  const indexes = [...new Set([...oldIndexes.keys(), ...newIndexes.keys()])]
    .filter((name) => !sameJson(oldIndexes.get(name)?.fields, newIndexes.get(name)?.fields));
  const changedFields = new Set([...added, ...removed, ...retyped.map((change) => change.field), ...required.map((change) => change.field), ...picklists]);
  const unplanned = planned == null || before == null ? [] : [...changedFields].filter((field) => !planned.includes(field));
  return { added, removed, retyped, required, picklists, indexes, unplanned };
}

/** Pure: the one line a person reads. */
export function diffLine(diff) {
  const parts = [];
  if (diff.added.length) parts.push(`added ${diff.added.join(', ')}`);
  if (diff.removed.length) parts.push(`removed ${diff.removed.join(', ')}`);
  for (const change of diff.retyped) parts.push(`${change.field} ${change.from} → ${change.to}`);
  for (const change of diff.required) parts.push(`${change.field} ${change.required ? 'now required' : 'no longer required'}`);
  if (diff.picklists.length) parts.push(`picklists changed: ${diff.picklists.join(', ')}`);
  if (diff.indexes.length) parts.push(`indexes changed: ${diff.indexes.join(', ')}`);
  const line = parts.join(' · ') || 'no change';
  return diff.unplanned.length ? `${line} · NOT IN THE PLAN: ${diff.unplanned.join(', ')}` : line;
}
