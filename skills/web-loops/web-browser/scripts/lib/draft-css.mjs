// Draft CSS for measure-blocks.mjs, worked out in Node before it goes into the page. It turns the
// files a builder already has (a page header's HTML, an apply_page_edits args file, a block's CSS
// file) into a list of <style> tags to put in the page for one measure.
//
// How the platform draws page CSS, as a preview page shows it:
// - Each `<style id="…">` of the page header keeps its id in <head>, so a draft tag with the same
//   id replaces it.
// - Every block's customCSS goes into ONE tag, `<style id="block-styles-<pageId>__r_<n>_">`, as:
//   the @keyframes of every block first, then `[data-page-scope-key="<key>"] { … }` holding every
//   block's rules, in the order the blocks are stored, with the comments taken out. A block's
//   `&` is the scope element.
// So a block's draft CSS replaces its old rules only when the whole tag is built again from the
// saved page with the draft in that block's place (`blockStylesText`). Without the saved page the
// draft is added after the tag, and the old rules still apply (`added` in the answer says so).
import fs from 'node:fs';

/** The text with every comment taken out. Strings and url() keep what they hold. */
export function stripComments(css) {
  let out = '';
  for (let at = 0; at < css.length; at++) {
    const char = css[at];
    if (char === '"' || char === "'") {
      const end = closeOfString(css, at);
      out += css.slice(at, end + 1);
      at = end;
    } else if (char === '/' && css[at + 1] === '*') {
      const end = css.indexOf('*/', at + 2);
      at = end < 0 ? css.length : end + 1;
    } else out += char;
  }
  return out;
}

function closeOfString(css, start) {
  const quote = css[start];
  for (let at = start + 1; at < css.length; at++) {
    if (css[at] === '\\') { at++; continue; }
    if (css[at] === quote || css[at] === '\n') return at;
  }
  return css.length - 1;
}

/** The index of the `}` that closes the `{` at `open`, strings respected; -1 when it never closes. */
export function closeOfBlock(css, open) {
  let depth = 0;
  for (let at = open; at < css.length; at++) {
    const char = css[at];
    if (char === '"' || char === "'") { at = closeOfString(css, at); continue; }
    if (char === '{') depth++;
    else if (char === '}') { depth--; if (depth === 0) return at; }
  }
  return -1;
}

/**
 * Splits one block's CSS into its top-level @keyframes (the platform lifts them out of the scope,
 * since a @keyframes cannot sit inside a style rule) and the rest.
 */
export function splitKeyframes(css) {
  const text = stripComments(css);
  const keyframes = [];
  let rest = '';
  let at = 0;
  const pattern = /@(?:-webkit-)?keyframes\b[^{]*\{/gu;
  for (let hit = pattern.exec(text); hit; hit = pattern.exec(text)) {
    const open = hit.index + hit[0].length - 1;
    const close = closeOfBlock(text, open);
    if (close < 0) break;
    if (depthAt(text, hit.index) !== 0) continue;
    rest += text.slice(at, hit.index);
    keyframes.push(text.slice(hit.index, close + 1).trim());
    at = close + 1;
    pattern.lastIndex = at;
  }
  rest += text.slice(at);
  return { keyframes, rest: rest.trim() };
}

function depthAt(css, index) {
  let depth = 0;
  for (let at = 0; at < index; at++) {
    const char = css[at];
    if (char === '"' || char === "'") { at = closeOfString(css, at); continue; }
    if (char === '{') depth++;
    else if (char === '}') depth--;
  }
  return depth;
}

/**
 * The text of the page's block-styles tag, built the way the platform builds it, from every
 * block's stored customCSS in stored order, with `drafts` ({ blockId: css }) in place of a
 * block's own. A drafted block with no stored CSS goes last.
 */
export function blockStylesText(blocks, drafts, scopeKey) {
  const order = Object.keys(blocks);
  for (const id of Object.keys(drafts)) if (!order.includes(id)) order.push(id);
  const keyframes = [];
  const rules = [];
  for (const id of order) {
    const css = Object.hasOwn(drafts, id) ? drafts[id] : blocks[id]?.additional?.customCSS;
    if (typeof css !== 'string' || !css.trim()) continue;
    const split = splitKeyframes(css);
    keyframes.push(...split.keyframes);
    if (split.rest) rules.push(split.rest);
  }
  return `${keyframes.join('\n')}\n[data-page-scope-key="${scopeKey}"] {\n${rules.join('\n')}\n}\n`;
}

/** The blocks of a page file saved by `ua entity context page … --save` (or a bare page). */
export function blocksOfPageFile(file) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const page = data?.cache?.page ?? data?.page ?? data;
  const blocks = page?.properties?.blocks;
  if (!blocks || typeof blocks !== 'object') throw new Error(`${file} holds no page blocks (properties.blocks)`);
  return { pageId: page.id ?? null, version: page.version ?? null, blocks };
}

/**
 * The tags of a page header (or footer) HTML: each `<style>` with its id when it has one, each
 * stylesheet `<link>`, and how many `<script>` tags were left out (a draft never runs a script).
 */
export function headerTags(html) {
  const styles = [];
  const links = [];
  let scripts = 0;
  const text = String(html ?? '').replace(/<!--[\s\S]*?-->/gu, '');
  for (const hit of text.matchAll(/<style\b([^>]*)>([\s\S]*?)<\/style\s*>/giu)) {
    const id = /\bid\s*=\s*["']?([^"'\s>]+)/iu.exec(hit[1])?.[1] ?? null;
    styles.push({ id, text: hit[2] });
  }
  for (const hit of text.matchAll(/<link\b[^>]*>/giu)) {
    if (!/\brel\s*=\s*["']?stylesheet/iu.test(hit[0])) continue;
    const href = /\bhref\s*=\s*["']([^"']+)["']/iu.exec(hit[0])?.[1];
    if (href) links.push(href);
  }
  for (const hit of text.matchAll(/<script\b/giu)) if (hit) scripts++;
  return { styles, links, scripts };
}

/**
 * What an apply_page_edits args file would write that is CSS: a page header and footer
 * (update_page_settings), each `<style>` a header or footer sent as `edits` adds or replaces
 * (in `css`, by id, so it replaces the live tag of that id), and each block's customCSS
 * (update_blocks `set additional.customCSS`). Every other step or edit is named in `skipped`.
 */
export function draftOfArgs(args) {
  const out = { header: null, footer: null, blocks: {}, css: [], skipped: [] };
  for (const [index, step] of (args?.steps ?? []).entries()) {
    const tool = step?.tool;
    const input = step?.args ?? step?.input ?? {};
    if (tool === 'update_page_settings' && input.customCode) {
      for (const side of ['header', 'footer']) {
        const code = input.customCode[side];
        if (typeof code === 'string') out[side] = code;
        for (const edit of Array.isArray(code?.edits) ? code.edits : []) {
          const isStyle = (edit.op === 'replace_tag' || (edit.op === 'add_tag' && (edit.tag ?? 'style') === 'style')) && typeof edit.text === 'string';
          if (isStyle) out.css.push({ id: edit.id, text: edit.text });
          else out.skipped.push(`step ${index} ${side} edit ${edit.op}${edit.id ? ` "${edit.id}"` : ''}: not drafted; it changes no <style> by id`);
        }
      }
      continue;
    }
    if (tool === 'update_blocks') {
      let used = false;
      for (const edit of input.edits ?? []) {
        for (const op of edit.ops ?? []) {
          if (op.op === 'set' && op.path === 'additional.customCSS' && typeof op.value === 'string' && edit.blockId) {
            out.blocks[edit.blockId] = op.value;
            used = true;
          }
        }
      }
      if (used) continue;
    }
    out.skipped.push(`step ${index} (${tool ?? 'no tool'}): not CSS`);
  }
  return out;
}

/**
 * Every draft source the request names, read into one draft:
 * { header?: file, footer?: file, args?: file, blocks?: { blockId: file }, css?: [{ id?, file|text }] }.
 */
export function readDraft(spec, read = (file) => fs.readFileSync(file, 'utf8')) {
  const draft = { header: null, footer: null, blocks: {}, css: [], skipped: [] };
  if (spec.args) {
    const fromArgs = draftOfArgs(JSON.parse(read(spec.args)));
    Object.assign(draft, { header: fromArgs.header, footer: fromArgs.footer, blocks: { ...fromArgs.blocks }, css: [...fromArgs.css], skipped: fromArgs.skipped });
  }
  if (spec.header) draft.header = read(spec.header);
  if (spec.footer) draft.footer = read(spec.footer);
  for (const [id, file] of Object.entries(spec.blocks ?? {})) draft.blocks[id] = read(file);
  for (const each of spec.css ?? []) draft.css.push({ id: each.id ?? null, text: each.file ? read(each.file) : String(each.text ?? '') });
  return draft;
}

/** Where the page's scope key goes in a draft; applyDraft fills it in inside the page. */
export const SCOPE_KEY = '__UA_SCOPE_KEY__';

/**
 * The tags to put in the page: [{ id, text, mode }] where mode is `replace` (a tag with this id is
 * there), `add` (a new tag), or `block-styles` (the page's block CSS tag, built again), plus the
 * links to add and notes on what was left out. `blockStyles` is { blocks } from the saved page
 * when it is known; without it a block draft is added in the page scope after the old rules. The
 * page's scope key is written as SCOPE_KEY and filled in inside the page.
 */
export function draftTags(draft, { blockStyles = null } = {}) {
  const tags = [];
  const links = [];
  const notes = [...draft.skipped];
  for (const [side, html] of [['header', draft.header], ['footer', draft.footer]]) {
    if (html === null) continue;
    const parts = headerTags(html);
    parts.styles.forEach((style, index) => tags.push({ id: style.id ?? `nebula-draft-${side}-${index + 1}`, text: style.text, mode: style.id ? 'replace' : 'add' }));
    links.push(...parts.links);
    if (parts.scripts) notes.push(`${side}: ${parts.scripts} <script> tag(s) not run; a draft only tries CSS`);
  }
  draft.css.forEach((each, index) => tags.push({ id: each.id ?? `nebula-draft-css-${index + 1}`, text: each.text, mode: each.id ? 'replace' : 'add' }));
  const blockIds = Object.keys(draft.blocks);
  if (blockIds.length) {
    if (blockStyles) {
      tags.push({ id: null, text: blockStylesText(blockStyles.blocks, draft.blocks, SCOPE_KEY), baseline: blockStylesText(blockStyles.blocks, {}, SCOPE_KEY), mode: 'block-styles' });
    } else {
      const css = blockIds.map((id) => splitKeyframes(draft.blocks[id]));
      const text = `${css.flatMap((each) => each.keyframes).join('\n')}\n[data-page-scope-key="${SCOPE_KEY}"] {\n${css.map((each) => each.rest).join('\n')}\n}\n`;
      tags.push({ id: 'nebula-draft-blocks', text, mode: 'add' });
      notes.push(`block CSS for ${blockIds.join(', ')} was added after the page's own; their saved rules still apply. Pass --page-file to replace them`);
    }
  }
  return { tags, links, notes };
}
