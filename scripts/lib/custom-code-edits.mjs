// Custom code edits: change one tag of a page's or an app's custom code
// without sending the whole header back.
//
// The platform stores a page's `customCode.header` and `footer`, and the app
// record's, as one string each, and its tools write each side whole. A header
// often holds 30 or more `<style id="…">` tags, so a builder that changed one
// rule used to read the whole header, patch it in a script and send it all
// back, and two builders on one page clashed on the version.
//
// So in an `update_page_settings` step of `apply_page_edits`, or in
// `update_app_settings` panel `customCode`, a side may be `{ edits: [...] }`
// instead of a string. The bridge reads the live side and its version, applies
// the edits, checks every other tag is byte for byte the same, and writes the
// whole side with the version it just read. When someone saved in between, the
// tool answers VERSION_CHANGED and nothing is written: the bridge reads again
// and applies the same edits to the new text, up to MOST_TRIES times.
//
// This narrows the race to the gap between one read and one write, a fraction
// of a second; only a patch operation on the server closes it.
//
// A tenant whose llm-tools applies the edits itself marks the tool with
// `_meta["ua/customCodeEdits"]` in its tool list (`SERVER_EDITS_META`). The
// bridge then sends the edits through as they are, and this file only decides
// that such a call names no version (`isEditsOnlyCall`).
//
// Pure: no files, no network. The bridge passes `read` and `write` in.
import { createHash } from 'node:crypto';

// One first try and three retries. Each retry follows a save that landed
// between our read and our write. Six builders racing on one page took 3 tries
// for the fifth and more for the sixth, so a retry also
// waits a short, random time first, which spreads the racers apart. Four in a
// row means the page is busy, and the builder is better told than kept waiting.
export const MOST_TRIES = 4;
const pause = (tryNumber) => new Promise((done) => { setTimeout(done, 250 * tryNumber + Math.floor(Math.random() * 500)); });

const OPS = ['replace_tag', 'add_tag', 'remove_tag', 'replace_text'];
const TAGS = ['style', 'script'];
const SIDES = ['header', 'footer'];
const PAGE_EDITS = 'apply_page_edits';
const APP_SETTINGS = 'update_app_settings';
const STEP = 'update_page_settings';

/** The `_meta` key on a tool whose server applies custom code edits itself. */
export const SERVER_EDITS_META = 'ua/customCodeEdits';

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const named = (value) => typeof value === 'string' && value.trim() !== '';
const hasEdits = (side) => isObject(side) && Object.hasOwn(side, 'edits');
const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');

export const EDITS_HELP = 'A side of custom code may be `{ "edits": [ … ] }` instead of the whole text. Each edit is '
  + '`{ "op": "replace_tag", "id", "text", "sha256"? }` (the inside of the `<style>` or `<script>` with that id), '
  + '`{ "op": "add_tag", "id", "text", "tag"?: "style" | "script" }` (added at the end), '
  + '`{ "op": "remove_tag", "id", "sha256"? }`, or `{ "op": "replace_text", "find", "text" }` (`find` must be there exactly once). '
  + '`sha256` is the sha256 of the whole tag as you read it, from `<style` or `<script` to its closing tag (`customCodeTags` in the read, `tags` in each edit reply): the call is refused when that tag changed since.';

/** The problems with one side's edit list, as text. */
function editProblems(edits, where) {
  if (!Array.isArray(edits) || edits.length === 0) return [`${where}.edits must be a list of 1 or more edits.`];
  return edits.flatMap((edit, at) => {
    const here = `${where}.edits[${at}]`;
    if (!isObject(edit) || !OPS.includes(edit.op)) return [`${here}.op must be one of ${OPS.join(', ')}.`];
    const problems = [];
    if (edit.op !== 'replace_text' && !named(edit.id)) problems.push(`${here}.id must name the tag's id.`);
    if (edit.op !== 'remove_tag' && typeof edit.text !== 'string') problems.push(`${here}.text must be a string.`);
    if (edit.op === 'replace_text' && (typeof edit.find !== 'string' || edit.find === '')) problems.push(`${here}.find must be the exact text to change.`);
    if (edit.op === 'add_tag' && edit.tag !== undefined && !TAGS.includes(edit.tag)) problems.push(`${here}.tag must be "style" or "script".`);
    if (edit.sha256 !== undefined) {
      if (edit.op !== 'replace_tag' && edit.op !== 'remove_tag') problems.push(`${here}.sha256 goes only on replace_tag and remove_tag.`);
      else if (typeof edit.sha256 !== 'string' || !/^[0-9a-f]{64}$/u.test(edit.sha256)) problems.push(`${here}.sha256 must be the 64-character lowercase hex sha256 of the tag.`);
    }
    const extra = Object.keys(edit).filter((key) => !['op', 'id', 'text', 'find', 'tag', 'sha256'].includes(key));
    if (extra.length) problems.push(`${here} has keys no edit takes: ${extra.join(', ')}.`);
    return problems;
  });
}

/** The sides of a custom code object that carry edits, or problems. */
function sidesOf(code, where) {
  const keys = Object.keys(code);
  const withEdits = SIDES.filter((side) => hasEdits(code[side]));
  if (withEdits.length === 0) return null;
  const problems = [];
  for (const key of keys) {
    if (!SIDES.includes(key)) problems.push(`${where}.${key} cannot go in the same call as edits. Send it in a call of its own.`);
    else if (!hasEdits(code[key])) problems.push(`${where}.${key} is whole text, and ${where}.${withEdits[0]} is edits. Send both sides as edits, or the whole text in a call of its own.`);
    else {
      const extra = Object.keys(code[key]).filter((k) => k !== 'edits');
      if (extra.length) problems.push(`${where}.${key} takes only \`edits\`, not ${extra.join(', ')}.`);
      problems.push(...editProblems(code[key].edits, `${where}.${key}`));
    }
  }
  return problems.length ? { problems } : { sides: Object.fromEntries(withEdits.map((side) => [side, code[side].edits])) };
}

/**
 * Whether a call edits custom code by `edits`: null when it does not, `{ problem }`
 * when its shape is wrong (nothing is sent), else what to read and write.
 */
export function customCodeEdits(name, args) {
  const a = isObject(args) ? args : {};
  let found = null;
  if (name === PAGE_EDITS && Array.isArray(a.steps)) {
    const at = a.steps.findIndex((step) => step?.tool === STEP && isObject(step.args?.customCode) && SIDES.some((side) => hasEdits(step.args.customCode[side])));
    if (at < 0) return null;
    const step = a.steps[at];
    const problems = [];
    if (a.steps.length !== 1) problems.push(`steps: a call with custom code edits holds that one ${STEP} step. Send the other ${a.steps.length - 1} step(s) in a call of their own.`);
    const extra = Object.keys(step.args).filter((key) => key !== 'customCode');
    if (extra.length) problems.push(`steps[${at}].args.${extra.join(', ')} cannot go in the same step as custom code edits. Send it in a step of its own call.`);
    if (!named(a.pageId)) problems.push('pageId is missing.');
    found = sidesOf(step.args.customCode, `steps[${at}].args.customCode`);
    if (problems.length || found.problems) return { problem: refusal(name, [...problems, ...(found.problems ?? [])]) };
    return { kind: 'page', name, pageId: a.pageId, interfaceId: a.interfaceId, sides: found.sides };
  }
  if (name === APP_SETTINGS && a.panel === 'customCode' && isObject(a.values)) {
    found = sidesOf(a.values, 'values');
    if (!found) return null;
    const problems = named(a.appId) ? [] : ['appId is missing.'];
    if (a.dryRun === true) problems.push('dryRun cannot go with custom code edits: the edits need a live read to apply to.');
    if (problems.length || found.problems) return { problem: refusal(name, [...problems, ...(found.problems ?? [])]) };
    return { kind: 'app', name, appId: a.appId, sides: found.sides };
  }
  return null;
}

/**
 * Whether a call's only change is custom code edits: every apply_page_edits step
 * is update_page_settings with nothing but sides sent as `edits`, or every
 * update_app_settings customCode value is. Each edit names its own tag, so such
 * a call needs no version: it is applied to what is stored when it writes.
 */
export function isEditsOnlyCall(name, args) {
  const a = isObject(args) ? args : {};
  const allEdits = (code) => isObject(code) && Object.keys(code).length > 0
    && Object.keys(code).every((key) => SIDES.includes(key) && hasEdits(code[key]));
  if (name === PAGE_EDITS) {
    return Array.isArray(a.steps) && a.steps.length > 0 && a.steps.every((step) => step?.tool === STEP
      && isObject(step.args) && Object.keys(step.args).every((key) => key === 'customCode') && allEdits(step.args.customCode));
  }
  return name === APP_SETTINGS && a.panel === 'customCode' && allEdits(a.values);
}

const refusal = (name, problems) => `Nothing was sent: ${name} with custom code edits has ${problems.length === 1 ? '1 problem' : `${problems.length} problems`}.\n${problems.map((line) => `- ${line}`).join('\n')}\n${EDITS_HELP}`;

// ---------------------------------------------------------------------------
// Tags

const COMMENT = /<!--[\s\S]*?(?:-->|$)/gu;
const OPEN = /<(style|script)\b([^>]*)>/giu;
const ID = /(?:^|\s)id\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/iu;

/**
 * Every `<style>` and `<script>` element of a side, in order, by where it sits:
 * { tag, id (null when it has none), start, innerStart, innerEnd, end }. A tag
 * inside an HTML comment is not a tag. An element with no closing tag runs to the end.
 */
export function tagsOf(text) {
  const comments = [...text.matchAll(COMMENT)].map((hit) => [hit.index, hit.index + hit[0].length]);
  const inComment = (at) => comments.some(([from, to]) => at >= from && at < to);
  const tags = [];
  OPEN.lastIndex = 0;
  for (let hit = OPEN.exec(text); hit; hit = OPEN.exec(text)) {
    if (inComment(hit.index)) continue;
    const tag = hit[1].toLowerCase();
    const innerStart = hit.index + hit[0].length;
    const close = new RegExp(`</${tag}\\s*>`, 'iu');
    const found = close.exec(text.slice(innerStart));
    const innerEnd = found ? innerStart + found.index : text.length;
    const end = found ? innerEnd + found[0].length : text.length;
    const id = ID.exec(hit[2]);
    tags.push({ tag, id: id ? (id[1] ?? id[2] ?? id[3]) : null, start: hit.index, innerStart, innerEnd, end });
    OPEN.lastIndex = end;
  }
  return tags;
}

const outer = (text, tag) => text.slice(tag.start, tag.end);

/** Each tag with an id: the sha256 and length of its whole text as stored, the `sha256` an edit sends. */
export function tagHashes(text) {
  return tagsOf(text).filter((tag) => tag.id).map((tag) => ({ id: tag.id, sha256: sha256(outer(text, tag)), length: tag.end - tag.start }));
}

/** `customCodeTags` for a stored custom code object, from the sides that are whole text. */
export function customCodeTagsOf(code) {
  const sides = SIDES.filter((side) => typeof code?.[side] === 'string');
  return sides.length ? Object.fromEntries(sides.map((side) => [side, tagHashes(code[side])])) : null;
}
const inner = (text, tag) => text.slice(tag.innerStart, tag.innerEnd);
const countOf = (text, part) => (part ? text.split(part).length - 1 : 0);

/**
 * One side with its edits applied, in order, each to the text the one before it
 * left: { text, touched, outside } or { problem }. `retry` says the side was read
 * again after a VERSION_CHANGED: an edit the text already holds is then done, so
 * running the same edits twice changes nothing. `touched` are the ids of the
 * tags an edit changed; `outside` is true when a replace_text changed text that
 * is in no tag with an id.
 */
export function applyEdits(original, edits, { side = 'header', retry = false, prefix = 'customCode.' } = {}) {
  let text = original;
  const touched = new Set();
  let outside = false;
  for (const [at, edit] of edits.entries()) {
    const where = `${prefix}${side}.edits[${at}] (${edit.op}${edit.id ? ` "${edit.id}"` : ''})`;
    const tags = tagsOf(text);
    if (edit.op === 'replace_text') {
      const count = countOf(text, edit.find);
      // Already done: `text` is there, and `find` is gone or is part of `text`
      // (adding a line after a tag's opening keeps `find` inside `text`).
      if (edit.text !== '' && countOf(text, edit.text) > 0 && (count === 0 || edit.text.includes(edit.find))) continue;
      if (count !== 1) return { problem: `${where}: \`find\` is in the ${side} ${count} times, and must be there exactly once. Make it longer, or use replace_tag.` };
      const from = text.indexOf(edit.find);
      const to = from + edit.find.length;
      const hit = tags.filter((tag) => tag.id && tag.start < to && tag.end > from);
      hit.forEach((tag) => touched.add(tag.id));
      if (hit.length === 0 || hit.some((tag) => from < tag.innerStart || to > tag.innerEnd)) outside = true;
      text = text.slice(0, from) + edit.text + text.slice(to);
      continue;
    }
    const same = tags.filter((tag) => tag.id === edit.id);
    if (same.length > 1) return { problem: `${where}: ${same.length} tags in the ${side} have id "${edit.id}". Use replace_text to change one of them.` };
    const [found] = same;
    // The same-tag check: the tag as stored now must be the one the builder read.
    const changedSinceRead = (current) => {
      if (!edit.sha256) return null;
      const stored = sha256(outer(text, current));
      return stored === edit.sha256 ? null
        : { problem: `${where}: the ${side} tag "${edit.id}" changed since it was read (sha256 ${edit.sha256.slice(0, 12)}… sent, ${stored.slice(0, 12)}… stored). Read the ${side} again and redo only your change on what is there now.` };
    };
    const goneSinceRead = edit.sha256 ? ', so it changed since it was read. Read it again' : '';
    if (edit.op === 'remove_tag') {
      if (!found) {
        if (retry) continue;
        return { problem: `${where}: the ${side} has no <style> or <script> with id "${edit.id}"${goneSinceRead}. Its ids: ${idList(tags)}.` };
      }
      const clash = changedSinceRead(found);
      if (clash) return clash;
      // Take the line break before the tag too, the one add_tag puts there.
      const start = found.start > 0 && text[found.start - 1] === '\n' ? found.start - 1 : found.start;
      text = text.slice(0, start) + text.slice(found.end);
      touched.add(edit.id);
      continue;
    }
    if (edit.op === 'replace_tag' && !found) return { problem: `${where}: the ${side} has no <style> or <script> with id "${edit.id}"${goneSinceRead}. Its ids: ${idList(tags)}. To add a tag, use add_tag.` };
    const tag = edit.op === 'add_tag' ? (edit.tag ?? 'style') : found.tag;
    if (new RegExp(`</${tag}`, 'iu').test(edit.text)) return { problem: `${where}: \`text\` holds </${tag}, which would end the tag early.` };
    if (edit.op === 'replace_tag') {
      if (inner(text, found) === edit.text) continue;
      const clash = changedSinceRead(found);
      if (clash) return clash;
      text = text.slice(0, found.innerStart) + edit.text + text.slice(found.innerEnd);
      touched.add(edit.id);
      continue;
    }
    // add_tag
    if (found) {
      if (inner(text, found) === edit.text && found.tag === tag) continue;
      return { problem: `${where}: the ${side} already has a <${found.tag}> with id "${edit.id}". To change it, use replace_tag.` };
    }
    const added = `<${tag} id="${edit.id}">${edit.text}</${tag}>`;
    text = text === '' ? added : `${text}${text.endsWith('\n') ? '' : '\n'}${added}`;
    touched.add(edit.id);
  }
  return { text, touched: [...touched], outside };
}

const idList = (tags) => {
  const ids = tags.map((tag) => tag.id).filter(Boolean);
  return ids.length ? ids.map((id) => `"${id}"`).join(', ') : 'none';
};

/** The side with every <style> and <script> cut out and no white space: the markup no tag edit may change. */
const markupOutsideTags = (text) => {
  let out = '', from = 0;
  for (const tag of tagsOf(text)) { out += text.slice(from, tag.start); from = tag.end; }
  return (out + text.slice(from)).replace(/\s+/gu, '');
};

/**
 * What changed between the side as read and the side about to be sent, other
 * than what the edits name: every tag with an id that no edit touched must be
 * there, byte for byte and in the same order; every tag with no id must be the
 * same; and the markup outside the tags must be the same unless a replace_text
 * changed it. An empty list proves the edit changed nothing else.
 */
export function otherChanges(before, after, { touched = [], outside = false } = {}) {
  const changes = [];
  const named = new Set(touched);
  const keep = (text) => tagsOf(text).filter((tag) => !(tag.id && named.has(tag.id)));
  const was = keep(before), now = keep(after);
  const wasIds = was.filter((tag) => tag.id).map((tag) => tag.id);
  const nowIds = now.filter((tag) => tag.id).map((tag) => tag.id);
  if (wasIds.join('\n') !== nowIds.join('\n')) changes.push(`the tags with ids are now ${nowIds.join(', ') || 'none'}, were ${wasIds.join(', ') || 'none'}`);
  const byId = new Map(now.filter((tag) => tag.id).map((tag) => [tag.id, outer(after, tag)]));
  for (const tag of was.filter((each) => each.id)) {
    if (byId.has(tag.id) && byId.get(tag.id) !== outer(before, tag)) changes.push(`tag "${tag.id}" changed`);
  }
  if (!outside) {
    const plainWas = was.filter((tag) => !tag.id).map((tag) => outer(before, tag));
    const plainNow = now.filter((tag) => !tag.id).map((tag) => outer(after, tag));
    if (plainWas.join('\0') !== plainNow.join('\0')) changes.push('a <style> or <script> with no id changed');
    if (markupOutsideTags(before) !== markupOutsideTags(after)) changes.push('the markup outside the tags changed');
  }
  return changes;
}

// ---------------------------------------------------------------------------
// Read, apply, write, and again on VERSION_CHANGED

/** Whether a tool answer says the version moved, wherever the tool put the code. */
export function isVersionChanged(result) {
  const found = (value, depth = 0) => {
    if (depth > 6 || value === null || typeof value !== 'object') return false;
    if (value.code === 'VERSION_CHANGED' || value.errorCode === 'VERSION_CHANGED') return true;
    return Object.values(value).some((each) => found(each, depth + 1));
  };
  // A save that loses the race inside the tenant, after the tool's own version
  // check passed, answers plain text with no code: "Version changed: expected 2,
  // found 3. Nothing was written."
  const said = (text) => /\bVERSION_CHANGED\b|Version changed: expected \d+, found \d+\. Nothing was written/u.test(text);
  return Boolean(result?.isError) && (result.content ?? []).some((item) => {
    if (item?.type !== 'text') return false;
    try { return found(JSON.parse(item.text)) || said(item.text); } catch { return said(item.text); }
  });
}

/**
 * Whether the platform failed on its side ("failed with HTTP 5xx"). Racing page
 * saves answered this once in 4. The save may or may
 * not have landed, and the edits are safe to run twice, so it is tried again
 * like a VERSION_CHANGED: the next read shows which.
 */
export function isPlatformFailure(result) {
  return Boolean(result?.isError) && (result.content ?? []).some((item) => item?.type === 'text' && /failed with HTTP 5\d\d\b/u.test(item.text));
}

const answerOf = (result) => {
  try { return JSON.parse(result?.content?.[0]?.text ?? ''); } catch { return null; }
};

/** The read call for the side, and how to take { version, sides } out of its answer. */
function readCall(plan) {
  if (plan.kind === 'page') {
    return {
      name: 'get_page_outlines',
      args: { interfaceId: plan.interfaceId, pageIds: [plan.pageId], view: 'settings', fullValues: ['pages.0.settings.customCode'] },
      take: (answer) => {
        const page = answer?.pages?.[0];
        return page ? { version: page.version, code: page.settings?.customCode ?? {} } : null;
      },
    };
  }
  return {
    name: 'get_app_settings',
    args: { appId: plan.appId, panel: 'customCode', fullValues: ['panels.customCode.values'] },
    take: (answer) => (answer?.panels?.customCode ? { version: answer.version, code: answer.panels.customCode.values ?? {} } : null),
  };
}

/** The write call's arguments: the caller's own, with the new sides and the version just read. */
function writeArgs(plan, args, version, sides) {
  if (plan.kind === 'page') {
    const { expectedVersions: _ignored, steps: _steps, ...rest } = args;
    return { ...rest, expectedVersions: { [plan.pageId]: version }, steps: [{ tool: STEP, args: { customCode: sides } }] };
  }
  const { expectedVersion: _ignored, values: _values, ...rest } = args;
  return { ...rest, expectedVersion: version, values: sides };
}

/** The stored side's sha256 from a digest or a whole string, or null. */
const shaOf = (value) => (typeof value === 'string' ? sha256(value) : typeof value?.sha256 === 'string' ? value.sha256 : null);

/**
 * Apply `plan`'s edits to the live custom code and write it, again on
 * VERSION_CHANGED. `read(name, args)` and `write(args)` call the tenant and
 * answer the tool result ({ content, isError }); `args` are the caller's
 * arguments. Answers the result to hand back: the write's own answer with a
 * `customCodeEdits` summary added, or a refusal.
 */
export async function writeCodeEdits(plan, args, { read, write, mostTries = MOST_TRIES, wait = pause }) {
  const how = readCall(plan);
  let lastClash = null, lastSent = null;
  for (let tryNumber = 1; tryNumber <= mostTries; tryNumber++) {
    if (tryNumber > 1) await wait(tryNumber);
    const readResult = await read(how.name, how.args);
    const live = readResult?.isError ? null : how.take(answerOf(readResult));
    if (!live || !Number.isInteger(live.version)) {
      return failed(`Nothing was written: ${how.name} did not answer the ${plan.kind}'s custom code and version.\n${readResult?.content?.[0]?.text ?? ''}`.trim());
    }
    // A write answered with a failure can still be stored. When the side reads
    // back exactly as last sent, it was: stop here rather than edit it again.
    if (lastSent && Object.entries(lastSent).every(([side, text]) => live.code[side] === text)) {
      return { content: [{ type: 'text', text: JSON.stringify({ ok: true, version: live.version, customCodeEdits: {
        note: `The ${plan.kind}'s custom code holds these edits: the write the platform answered with a failure was stored after all.`,
        sides: Object.fromEntries(Object.keys(lastSent).map((side) => [side, { readBack: `matches: the stored ${side} is exactly what was sent` }])) } }, null, 2) }] };
    }
    const send = {}, summary = {}, customCode = {};
    for (const [side, edits] of Object.entries(plan.sides)) {
      const stored = live.code[side];
      if (stored !== undefined && stored !== null && typeof stored !== 'string') {
        return failed(`Nothing was written: the ${side} came back shortened, not whole. Read it with ${how.name} and fullValues, then send it whole in a call of its own.`);
      }
      const before = stored ?? '';
      const applied = applyEdits(before, edits, { side, retry: tryNumber > 1, prefix: plan.kind === 'app' ? 'values.' : 'customCode.' });
      if (applied.problem) return failed(`Nothing was written: ${applied.problem}`);
      const others = otherChanges(before, applied.text, applied);
      if (others.length) return failed(`Nothing was written: the edits would also change more than they name in the ${side}: ${others.join('; ')}.`);
      const tags = tagsOf(applied.text);
      summary[side] = { changed: applied.touched, keptTags: tags.length - tags.filter((tag) => applied.touched.includes(tag.id)).length, chars: applied.text.length };
      // The same per-side summary a tenant that applies edits itself answers.
      customCode[side] = { changed: applied.touched, lengthBefore: before.length, length: applied.text.length, sha256: sha256(applied.text), tags: tagHashes(applied.text) };
      if (applied.text !== before) send[side] = applied.text;
    }
    if (Object.keys(send).length === 0) {
      return { content: [{ type: 'text', text: JSON.stringify({ ok: true, unchanged: true, version: live.version, customCode,
        customCodeEdits: { note: `Nothing was written: the ${plan.kind}'s custom code already holds these edits.`, sides: summary } }, null, 2) }] };
    }
    lastSent = send;
    const result = await write(writeArgs(plan, args, live.version, send));
    if (!result) return failed(`The ${plan.name} write got no answer. Read the ${plan.kind} again to see whether it was saved.`);
    if (isVersionChanged(result) || isPlatformFailure(result)) { lastClash = result; continue; }
    if (result?.isError) return result;
    const proof = await proofOf(plan, result, send, { read, how });
    const answer = answerOf(result) ?? {};
    const tries = tryNumber === 1 ? 'first try' : `try ${tryNumber}: ${tryNumber - 1} write(s) were refused because the ${plan.kind} changed or the platform failed, so it read again and applied the same edits`;
    return { ...result, content: [{ type: 'text', text: JSON.stringify({ ...answer, customCode, ...(tryNumber > 1 ? { tries: tryNumber } : {}),
      customCodeEdits: { readVersion: live.version, tries, sides: Object.fromEntries(Object.entries(summary).map(([side, each]) => [side, { ...each, readBack: proof[side] ?? 'unchanged, not sent' }])) } }, null, 2) }] };
  }
  const text = lastClash?.content?.[0]?.text ?? '';
  return failed(`VERSION_CHANGED: each of ${mostTries} writes was refused, because the ${plan.kind} was saved by someone else between the read and the write, or the platform failed. Nothing was written by the last try. Wait a moment and send the same edits again: an edit that already landed is kept, not done twice.\n${text}`);
}

const failed = (text) => ({ content: [{ type: 'text', text }], isError: true });

/**
 * Per side sent, whether the stored text is exactly the text sent, by sha256.
 * The app write answers what it stored; a page write does not, so the page is
 * read once more. A mismatch means another save landed after this one.
 */
async function proofOf(plan, result, sent, { read, how }) {
  let stored = plan.kind === 'app' ? answerOf(result)?.stored : null;
  if (!stored) {
    const again = await read(how.name, { ...how.args, fullValues: undefined });
    stored = how.take(answerOf(again))?.code ?? {};
  }
  return Object.fromEntries(Object.entries(sent).map(([side, text]) => {
    const storedSha = shaOf(stored?.[side]);
    return [side, storedSha === sha256(text) ? `matches: the stored ${side} is exactly what was sent (sha256 ${storedSha.slice(0, 12)})`
      : `differs: the stored ${side} is not what was sent${storedSha ? '' : ' (no read-back)'}; another save may have landed after this one. Read it again before you report.`];
  }));
}

/**
 * A read reply from a tenant that does not list `customCodeTags` itself, with
 * them added from each custom code side that came back whole: per page for
 * get_page_outlines, top level for get_app_settings with the customCode panel.
 * A side that came back shortened has no hashes; read it with fullValues.
 */
export function withCustomCodeTags(name, reply) {
  const item = reply?.result?.content?.[0];
  if (reply?.result?.isError || item?.type !== 'text') return reply;
  let answer;
  try { answer = JSON.parse(item.text); } catch { return reply; }
  let added = false;
  if (name === 'get_page_outlines' && Array.isArray(answer?.pages)) {
    for (const page of answer.pages) {
      const tags = page && !page.customCodeTags ? customCodeTagsOf(page.settings?.customCode) : null;
      if (tags) { page.customCodeTags = tags; added = true; }
    }
  } else if (name === 'get_app_settings' && answer?.panels?.customCode && !answer.customCodeTags) {
    const tags = customCodeTagsOf(answer.panels.customCode.values);
    if (tags) { answer.customCodeTags = tags; added = true; }
  }
  return added ? { ...reply, result: { ...reply.result, content: [{ ...item, text: JSON.stringify(answer) }, ...reply.result.content.slice(1)] } } : reply;
}
