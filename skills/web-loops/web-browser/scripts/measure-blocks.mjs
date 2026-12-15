#!/usr/bin/env node
// Measures named parts of a WEB page in UnifyApps Headless's browser (app-verify's browser.mjs), in
// one call: their boxes, computed styles, parents, gaps, the CSS rules that set a value and which
// one wins, CSS variables, ::before and ::after, text lines, and a screenshot of each. It can first
// size the window, reach a state (click, type, wait), and try draft CSS (a page header, an
// apply_page_edits args file, a block's CSS) before saving it, answering before and after side by
// side. It replaces the dom.js, m.js, gaps.js, who.js and b.sh scripts builders wrote by hand.
// Node 22, no dependencies.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { realpathSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { BrowserError, command, extractJson, openPage, run } from './lib/driver.mjs';
import { UsageError, main } from './lib/cli.mjs';
import { blocksOfPageFile, draftTags, readDraft } from './lib/draft-css.mjs';
import { applyDraft, fillFrame, pageFiles, pageStep, readWatch, startWatch, undoDraft, waitInPage } from './lib/measure-blocks-page.mjs';
import { between, changes, measureSource, PAGE_TASKS, STYLE_KEYS } from './lib/measure-blocks/measureSource.mjs';

const { afterDraw, locateTarget, measureTargets, settle } = PAGE_TASKS;

const HELP = `Usage:
  node measure-blocks.mjs --browser <folder> [--url <preview url>] (--request <file.json> | --target <part> ...) [flags]

Measures parts of the page open in the browser folder (open-page it first, or pass --url). A part
is a block id (b_X), text:<words> (the innermost visible element showing those words, or with them
as its aria-label or placeholder: text:Save order), or any CSS selector ([data-test-id=save-button]).

Quick flags (one call, every --target gets the same asks):
  --target <part>        repeat for each part; name it with name=<part> (save=[data-test-id=save-button])
  --all                  every match of each part (up to 20), hidden ones too, in page order, each
                         with "visible"; without it, the first visible match. In a request, "nth"
                         picks the nth visible match and "within" keeps matches inside another part
  --root <part>          positions ("at") from this part's top-left (default: the app's top-left);
                         "box" is always from the window's top-left, and "toEdges" is the space
                         to the window's right and bottom edges
  --between <a>,<b>      the space from part a to part b (by name), repeatable
  --styles <keys>        computed keys, comma-separated, or none (default: display, position, width, height,
                         padding, margin, gap, font-size, font-weight, line-height, font-family, color,
                         background-color, border-radius, border, box-shadow, opacity, overflow, z-index)
  --parents              each parent up to the page root: box, display, width, padding, margin, overflow
  --gaps                 the space between each pair of visible children (below, right)
  --rules <keys>         every rule that sets each key, most winning first, with its sheet or
                         <style id>, selector, specificity, @media and layer; wins:true when the
                         first one's value is the computed value, wins:null when it cannot be told
  --vars <names>         CSS variables on the part, with or without their -- (a name starting with
                         -- needs --vars=--x); a name ending in * is a prefix (ds-*)
  --pseudo <list>        ::before, ::after, ::placeholder…: content, size, colours (and rules)
  --text                 text, line count, each line's box, scroll sizes, clipped, ellipsis
  --html <chars>         the part's HTML, svg paths and style tags cut out
  --shot                 a screenshot of each part (CSS pixels), saved in the browser folder
  --fonts / --files      fonts the page holds / css, js and font files it loaded, with status
  --style-tags           the page's <style id> tags and their sizes
  --find-css <text>      which <style> tags hold this text (did a saved rule reach the page)
  --width <px> --height <px>  size the window first; --fill-frame makes the preview's phone
                         frame fill it, so the page lays out at exactly that size
Draft CSS (put in for this measure only, then taken out; the answer has before and after):
  --header <file>        a page header's HTML: each <style id> replaces the page's tag with that id
  --args <file>          an apply_page_edits args file: its page header and block customCSS
  --block-css <b_X>=<file>  a block's whole customCSS, repeatable
  --css [<id>=]<file>    a stylesheet; with an id it replaces that <style id>
  --page-file <file>     the page saved by \`ua entity context page … --save\`: with it, a block's
                         draft replaces its saved rules; without it, it is added after them
  --keep-draft           leave the draft in the page (undo later with --undo-draft). Without it the
                         draft is taken out after the measure: --style-tags then shows no
                         nebula-draft-* tag, and the parts measure as before
  --undo-draft           take a kept draft out, and do nothing else
Output: a short answer, one line per part with the values asked for. Read it as printed; it needs
no script. A part wider than the window, a missing part and anything left out are in "notes".
  --out <file>           also save every field there, as JSON, for a value the short answer leaves out

--request <file.json> takes everything above and steps, in one file:
  { "window": { "width": 375, "height": 812, "fillFrame": true },
    "steps": [ {"click": "<part>"}, {"fill": ["<part>", "text"]}, {"type": "text"}, {"press": "Enter"},
               {"hover": "<part>"}, {"focus": "<part>"}, {"blur": "<part>"}, {"scroll": ["<part>", 120]},
               {"waitFor": {"sel": "<part>", "gone": true, "attr": ["data-state", "LISTENING"],
                            "text": "…", "textGone": "…", "capMs": 20000}},
               {"settle": 500}, {"pauseAnimationsAt": 1200}, {"playAnimations": true} ],
    "watch": { "targets": ["<part>", …], "attrs": ["aria-busy"], "text": true, "everyMs": 100, "forMs": 120000 },
    "targets": [ { "name": "save", "sel": "[data-test-id=save-button]", "styles": [...], "parents": true,
                   "gaps": true, "rules": ["padding-bottom"], "vars": ["--ds-*"],
                   "pseudo": ["::before"], "text": true, "html": 800, "shot": true, "all": false,
                   "nth": 0, "within": "b_form", "root": "b_form" } ],
    "between": [ ["save", "cancel"] ],
    "draft": { "header": "<file>", "args": "<file>", "blocks": { "b_X": "<file>" },
               "css": [ { "id": "…", "file": "<file>" } ], "pageFile": "<file>", "keep": false },
    "fonts": true, "files": true, "styleTags": true, "findCss": "…" }
Steps run in order; a step that fails stops the rest, and the parts are still measured. Waits poll
until true with a cap, never sleep. The watch starts before the steps, so a state shorter than a
second is still caught; it runs until the measure ends (forMs caps it). Paths in the request are read from the request file's folder.

The short answer is one JSON object of short lines: { ok, viewport, parts: { <name>: line or [lines] },
steps, changed, draft, between, watch, fonts, files, styleTags, foundIn, shots, notes, more }.
The --out file holds { ok, url, viewport, app, steps, targets, between, before, changed, draft, watch,
fonts, files, failed, styleTags, foundIn, shots, notes }. Positions are CSS pixels; "box" is from the window's top-left,
"at" from the root's. Exit codes: 0 measured · 1 a browser command failed · 2 usage · 3-7 open-page's own.`;

const STEP_KINDS = ['click', 'fill', 'type', 'press', 'hover', 'focus', 'blur', 'scroll', 'waitFor', 'settle', 'pauseAnimationsAt', 'playAnimations'];

// A list flag may be given once with commas or repeated (--rules a --rules b); every value counts.
const list = (text) => [text ?? []].flat().flatMap((each) => String(each).split(',')).map((each) => each.trim()).filter(Boolean);

function evalPage(folder, fn, opts, { env, timeoutMs = 120000 } = {}) {
  const result = run(folder, ['eval', measureSource(fn, opts), '--raw'], { timeoutMs, env });
  if (result.status !== 0) throw new BrowserError(`eval: ${result.message}`, result.status, 'eval');
  return extractJson(result.stdout);
}

/** A part as written: `name=selector` names it; a bare part is named after itself. */
export function parseTarget(text) {
  const at = text.indexOf('=');
  const named = at > 0 && /^[\w-]+$/u.test(text.slice(0, at)) && !text.startsWith('[');
  return named ? { name: text.slice(0, at), sel: text.slice(at + 1) } : { name: text, sel: text };
}

/** The request from --request, or built from the quick flags. Throws UsageError when it cannot run. */
export function readRequest(values, read = (file) => fs.readFileSync(file, 'utf8')) {
  let request;
  let base = process.cwd();
  if (values.request) {
    try { request = JSON.parse(read(values.request)); } catch (error) { throw new UsageError(`--request ${values.request}: ${error.message}`); }
    base = path.dirname(path.resolve(values.request));
  } else {
    const asks = {
      styles: list(values.styles).includes('none') ? false : values.styles ? list(values.styles) : undefined, parents: values.parents || undefined, gaps: values.gaps || undefined,
      rules: values.rules ? list(values.rules) : undefined, vars: values.vars ? list(values.vars) : undefined, pseudo: values.pseudo ? list(values.pseudo) : undefined,
      text: values.text || undefined, html: values.html ? Number(values.html) : undefined, shot: values.shot || undefined, all: values.all || undefined, root: values.root,
    };
    request = { targets: (values.target ?? []).map((each) => ({ ...parseTarget(each), ...asks })) };
    if (values.between?.length) request.between = values.between.map((pair) => list(pair));
    if (values.width || values.height) request.window = { width: Number(values.width), height: Number(values.height), fillFrame: Boolean(values['fill-frame']) };
    const blocks = {};
    for (const pair of values['block-css'] ?? []) {
      const at = pair.indexOf('=');
      if (at < 1) throw new UsageError(`--block-css takes <blockId>=<file>, not ${pair}`);
      blocks[pair.slice(0, at)] = pair.slice(at + 1);
    }
    const css = (values.css ?? []).map((each) => { const at = each.indexOf('='); return at > 0 && !each.slice(0, at).includes('/') ? { id: each.slice(0, at), file: each.slice(at + 1) } : { file: each }; });
    if (values.header || values.args || Object.keys(blocks).length || css.length) {
      request.draft = { header: values.header, args: values.args, blocks, css, pageFile: values['page-file'], keep: Boolean(values['keep-draft']) };
    }
    if (values.fonts) request.fonts = true;
    if (values['style-tags']) request.styleTags = true;
    if (values['find-css']) request.findCss = values['find-css'];
    if (values.files) request.files = true;
  }
  const resolve = (file) => (file ? path.resolve(base, file) : file);
  if (request.draft) {
    const d = request.draft;
    request.draft = { ...d, header: resolve(d.header), footer: resolve(d.footer), args: resolve(d.args), pageFile: resolve(d.pageFile),
      blocks: Object.fromEntries(Object.entries(d.blocks ?? {}).map(([id, file]) => [id, resolve(file)])), css: (d.css ?? []).map((each) => (each.file ? { ...each, file: resolve(each.file) } : each)) };
  }
  request.targets = (request.targets ?? []).map((t, index) => {
    if (!t || !t.sel) throw new UsageError(`target ${index + 1} has no sel (a block id or a CSS selector)`);
    return { name: t.name ?? t.sel, ...t };
  });
  const names = request.targets.map((t) => t.name);
  const twice = names.find((name, index) => names.indexOf(name) !== index);
  if (twice) throw new UsageError(`two targets are named ${twice}; name each one (name=<part>)`);
  for (const [index, step] of (request.steps ?? []).entries()) {
    const kind = Object.keys(step ?? {})[0];
    if (!STEP_KINDS.includes(kind) || Object.keys(step).length !== 1) throw new UsageError(`step ${index + 1} must be one of ${STEP_KINDS.join(', ')}, as { "<kind>": … }`);
  }
  for (const pair of request.between ?? []) {
    if (!Array.isArray(pair) || pair.length !== 2 || pair.some((name) => !names.includes(name))) throw new UsageError(`between takes pairs of target names, not ${JSON.stringify(pair)}`);
  }
  if (request.window && !(request.window.width > 0 && request.window.height > 0)) throw new UsageError('the window needs both --width and --height (CSS pixels)');
  if (!request.targets.length && !request.fonts && !request.files && !request.watch && !request.styleTags && !request.findCss) throw new UsageError('nothing to measure: give --target <part> (repeatable), --fonts, --files, --style-tags, --find-css, or a --request file');
  return request;
}

// What a builder reads: the values it asked for, one short line per part. A builder never needs to
// parse this; --out saves every field as JSON. In the first real runs the full answer was up to
// 27,000 characters on one line, and every builder wrote a script to cut it down.
const QUIET = new Set(['0px', 'none', 'normal', 'auto', 'rgba(0, 0, 0, 0)', 'static', 'visible', '1', '0px 0px', '0px 0px 0px 0px']);
const cut = (text, n) => (String(text).length > n ? `${String(text).slice(0, n - 1)}…` : String(text));
const boxText = (b) => `${b.w}x${b.h} at ${b.x},${b.y}`;

/** One line per measured item, with only what the target asked for (and the non-default basics). */
export function itemLine(target, item) {
  const parts = [`${item.part}${item.visible ? '' : ' (hidden)'} ${boxText(item.box)}${item.toEdges ? ` (to right edge ${item.toEdges.right}, to bottom ${item.toEdges.bottom})` : ''}`];
  if (item.styles) {
    const asked = Array.isArray(target.styles) && target.styles.length;
    // The basic keys show only when nothing else was asked: with --rules or --text the line stays short.
    const askedOther = ['rules', 'parents', 'gaps', 'text', 'vars', 'pseudo', 'html'].some((k) => (Array.isArray(target[k]) ? target[k].length : target[k]));
    const shown = asked ? Object.entries(item.styles) : askedOther ? [] : Object.entries(item.styles).filter(([, v]) => v && !QUIET.has(v));
    if (shown.length) parts.push(shown.map(([k, v]) => `${k}: ${cut(v, 60)}`).join(', '));
  }
  for (const [key, r] of Object.entries(item.rules ?? {})) {
    const top = r.rules[0];
    const more = r.rules.length - 1 + (r.more ?? 0);
    parts.push(top ? `${key} ${r.computed} from ${top.sheet} ${cut(top.selector ?? '', 90)} (${top.specificity}${top.important ? ', !important' : ''}${top.via ? `, via ${top.via}` : ''})${top.wins === true ? '' : ' [winner not confirmed]'}${more ? `, ${more} more rule(s)` : ''}`
      : `${key} ${r.computed}: no rule sets it (inherited or default)`);
  }
  if (item.parents) parts.push(`parents: ${item.parents.slice(0, 6).map((p) => `${p.part} ${p.box.w}x${p.box.h}${p.display && p.display !== 'block' ? ` ${p.display}` : ''}${p.gap && !QUIET.has(p.gap) ? ` gap ${p.gap}` : ''}${p.padding && !QUIET.has(p.padding) ? ` pad ${p.padding}` : ''}`).join(' < ')}`);
  if (item.gaps) parts.push(`gaps below: ${item.gaps.map((g) => g.below).join(', ') || 'none'} (${item.children} children)`);
  if (item.text) parts.push(`text: ${item.text.lines} line(s)${item.text.clipped ? ', clipped' : ''}${item.text.ellipsis ? ', ellipsis' : ''} "${cut(item.text.text, 50)}"`);
  if (item.vars) { const v = Object.entries(item.vars); parts.push(`vars: ${v.slice(0, 15).map(([k, x]) => `${k}: ${x}`).join(', ')}${v.length > 15 ? `, +${v.length - 15} more` : ''}`); }
  for (const [name, p] of Object.entries(item.pseudo ?? {})) parts.push(p.drawn ? `${name} ${p.content} ${p.width}x${p.height}` : `${name} not drawn${p.why ? ` (${p.why})` : ''}`);
  if (item.html) parts.push(`html: ${cut(item.html, 300)}`);
  return parts.join(' | ');
}

/** The short answer: { ok, viewport, parts: { name: line or [lines] }, changed, … notes }. */
export function shortAnswer(answer, request, { out = null } = {}) {
  const parts = {};
  for (const t of answer.targets ?? []) {
    const target = request.targets.find((each) => each.name === t.name) ?? {};
    const lines = t.items.map((item) => itemLine(target, item));
    parts[t.name] = !t.found ? 'matched nothing' : lines.length === 1 && t.found === 1 ? lines[0] : [`${t.found} match(es), ${t.visible} visible`, ...lines];
  }
  const short = { ok: answer.ok, ...(answer.viewport ? { viewport: `${answer.viewport.w}x${answer.viewport.h} at ${answer.viewport.scale}x` } : {}), parts };
  if (answer.steps) short.steps = answer.steps.map((x) => `${x.step}: ${x.ok ? 'ok' : `failed (${x.error})`}${x.note ? ` (${x.note})` : ''}`);
  if (answer.changed) short.changed = answer.changed.filter((c) => !/\.rules\.[^.]+\.(rules|more)\b/u.test(c.path)).slice(0, 25).map((c) => `${c.target} ${c.path.replace(/^items\.0\./u, '')}: ${JSON.stringify(c.before)} -> ${JSON.stringify(c.after)}`);
  if (answer.draft) short.draft = answer.draft.applied.map((a) => `${a.id} ${a.mode}${a.ok ? '' : ` failed (${a.error})`}`).join(', ') + (answer.draft.kept ? ' (kept in the page)' : ' (taken out again)');
  if (answer.between) short.between = answer.between.map((b) => (b.missing ? `${b.from} to ${b.to}: ${b.missing} not found` : `${b.from} to ${b.to}: below ${b.below}, right ${b.right}, centres ${b.centreDx},${b.centreDy}${b.bInsideA ? `, inside ${b.from} by ${JSON.stringify(b.bInsideA)}` : ''}${b.aInsideB ? `, inside ${b.to} by ${JSON.stringify(b.aInsideB)}` : ''}`));
  if (answer.watch) short.watch = answer.watch.changes.slice(0, 30).map((c) => `${c.t} ms ${c.name}: ${c.present === false ? 'gone' : `${c.visible ? 'shown' : 'hidden'}${c.box ? ` ${boxText(c.box)}` : ''}${Object.entries(c).filter(([k]) => !['t', 'name', 'present', 'visible', 'box', 'display', 'opacity'].includes(k)).map(([k, v]) => ` ${k}=${cut(v, 40)}`).join('')}`}`).concat(answer.watch.changes.length > 30 ? [`+${answer.watch.changes.length - 30} more changes (--out)`] : []);
  if (answer.fonts) short.fonts = `${answer.fonts.filter((f) => f.status === 'loaded').length} loaded: ${[...new Set(answer.fonts.filter((f) => f.status === 'loaded').map((f) => f.family))].slice(0, 20).join(', ')}`;
  if (answer.files) short.files = `${answer.files.length} file(s), ${answer.failed.length} failed${answer.failed.length ? `: ${answer.failed.slice(0, 10).map((f) => `${f.status} ${f.path}`).join(', ')}` : ''}`;
  if (answer.styleTags) short.styleTags = answer.styleTags.map((t) => `${t.id} (${t.chars})`).join(', ');
  if (answer.foundIn) short.foundIn = answer.foundIn.map((f) => f.id).join(', ') || 'no <style> tag holds it';
  if (answer.shots) short.shots = answer.shots.map((x) => x.file ?? `${x.target} ${x.when}: ${x.error}`);
  if (answer.notes?.length) short.notes = answer.notes;
  short.more = out ? `every field is in ${out}; read it with Read only if a value is missing here` : 'ask for more keys (--styles, --rules), or add --out <file> to save every field';
  return short;
}

/** The playwright target of a located part: its CSS path, through its frame when it is in one. */
const targetOf = (located) => (located.inFrame && located.frameIndex >= 0 ? `iframe >> nth=${located.frameIndex} >> internal:control=enter-frame >> ${located.path}` : located.path);

function runSteps(folder, steps, { env }) {
  const done = [];
  for (const step of steps) {
    const kind = Object.keys(step)[0];
    const value = step[kind];
    const started = Date.now();
    const record = (fields) => { done.push({ step: kind, ...(typeof value === 'object' ? { value } : { value }), ...fields, ms: Date.now() - started }); return fields.ok; };
    try {
      if (['click', 'hover', 'fill'].includes(kind)) {
        const sel = kind === 'fill' ? value[0] : value;
        const located = evalPage(folder, locateTarget, { sel }, { env });
        if (!located.found) { record({ ok: false, error: located.error ?? `${sel} not found` }); break; }
        const args = kind === 'fill' ? ['fill', targetOf(located), String(value[1])] : [kind, targetOf(located)];
        const result = command(folder, args, { env, check: false });
        if (!record(result.status === 0 ? { ok: true } : { ok: false, error: result.message })) break;
      } else if (kind === 'type' || kind === 'press') {
        const result = command(folder, [kind, String(value)], { env, check: false });
        if (!record(result.status === 0 ? { ok: true } : { ok: false, error: result.message })) break;
      } else if (kind === 'waitFor') {
        const seen = evalPage(folder, waitInPage, value, { env, timeoutMs: (value.capMs ?? 10000) + 30000 });
        if (!record(seen.ok ? { ok: true } : { ok: false, error: `not true within ${value.capMs ?? 10000} ms` })) break;
      } else if (kind === 'settle') {
        const still = evalPage(folder, settle, { quietMs: typeof value === 'number' ? value : 500, capMs: 8000 }, { env });
        record({ ok: true, settled: still.settled });
      } else {
        const opts = kind === 'scroll' ? { kind, sel: value[0], top: value[1] } : kind === 'pauseAnimationsAt' ? { kind, ms: Number(value) } : { kind, sel: typeof value === 'string' ? value : null };
        const answer = evalPage(folder, pageStep, opts, { env });
        const { ok, ...rest } = answer;
        if (!record({ ok: Boolean(ok), ...rest })) break;
      }
    } catch (error) {
      record({ ok: false, error: error.message });
      break;
    }
  }
  return done;
}

function shoot(folder, targets, label, { env }) {
  const shots = [];
  for (const t of targets.filter((each) => each.shot)) {
    const located = evalPage(folder, locateTarget, { sel: t.sel }, { env });
    if (!located.found) { shots.push({ target: t.name, when: label, file: null, error: 'not found' }); continue; }
    const name = `measure-${t.name.replace(/[^\w-]/gu, '_')}-${label}.png`;
    const result = command(folder, ['screenshot', targetOf(located), `--filename=${name}`], { env, check: false });
    const file = path.join(folder, name);
    shots.push({ target: t.name, when: label, file: result.status === 0 && fs.existsSync(file) ? file : null, ...(result.status === 0 ? {} : { error: result.message }) });
  }
  return shots;
}

export async function runMeasure(argv, { env = process.env } = {}) {
  const { values } = parseArgs({
    args: argv,
    options: {
      browser: { type: 'string' }, url: { type: 'string' }, request: { type: 'string' }, target: { type: 'string', multiple: true }, all: { type: 'boolean' }, root: { type: 'string' },
      styles: { type: 'string', multiple: true }, parents: { type: 'boolean' }, gaps: { type: 'boolean' }, rules: { type: 'string', multiple: true }, vars: { type: 'string', multiple: true }, pseudo: { type: 'string', multiple: true },
      text: { type: 'boolean' }, html: { type: 'string' }, shot: { type: 'boolean' }, fonts: { type: 'boolean' }, files: { type: 'boolean' }, 'style-tags': { type: 'boolean' }, 'find-css': { type: 'string' },
      width: { type: 'string' }, height: { type: 'string' }, 'fill-frame': { type: 'boolean' },
      header: { type: 'string' }, args: { type: 'string' }, 'block-css': { type: 'string', multiple: true }, css: { type: 'string', multiple: true }, 'page-file': { type: 'string' },
      'keep-draft': { type: 'boolean' }, 'undo-draft': { type: 'boolean' }, between: { type: 'string', multiple: true }, out: { type: 'string' }, help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help) return { help: HELP };
  if (!values.browser) throw new UsageError('measure-blocks.mjs needs --browser <folder> (the browser folder open-page used)');
  const folder = path.resolve(values.browser);
  if (values['undo-draft']) return { ok: true, ...evalPage(folder, undoDraft, {}, { env }) };
  const request = readRequest(values);

  let opened = null;
  if (values.url) {
    opened = openPage(folder, values.url, { env });
    if (!opened.ok) throw new BrowserError(`open-page: ${opened.message}`, opened.code, 'open-page');
  }
  const notes = [];
  const answer = { ok: true };
  if (request.window) {
    command(folder, ['resize', request.window.width, request.window.height], { env });
    if (request.window.fillFrame) {
      const frame = evalPage(folder, fillFrame, { width: request.window.width, height: request.window.height }, { env });
      answer.frame = frame;
      if (!frame.frame) notes.push('--fill-frame: this page has no preview phone frame (.mobile-view .device); the window size alone was set');
      else notes.push(`the window stays ${request.window.width}x${request.window.height} and the phone frame fills it until the next open-page`);
    }
  }
  evalPage(folder, settle, { quietMs: 400, capMs: 6000 }, { env });

  if (request.watch) {
    const w = request.watch;
    evalPage(folder, startWatch, { targets: (w.targets ?? []).map((each) => (typeof each === 'string' ? parseTarget(each) : each)), attrs: w.attrs ?? [], text: Boolean(w.text), everyMs: w.everyMs ?? 100, forMs: w.forMs ?? 120000 }, { env });
  }
  if (request.steps?.length) {
    answer.steps = runSteps(folder, request.steps, { env });
    const failed = answer.steps.find((step) => !step.ok);
    if (failed) notes.push(`step ${failed.step} failed (${failed.error}); the steps after it did not run, and the parts were measured as the page is now`);
  }

  const opts = { targets: request.targets, styleKeys: STYLE_KEYS };
  const measureNow = () => (request.targets.length ? evalPage(folder, measureTargets, opts, { env, timeoutMs: 180000 }) : null);
  let shots = [];
  if (request.draft) {
    const draft = readDraft(request.draft);
    const blockStyles = request.draft.pageFile ? { blocks: blocksOfPageFile(request.draft.pageFile).blocks } : null;
    const { tags, links, notes: draftNotes } = draftTags(draft, { blockStyles });
    notes.push(...draftNotes);
    const before = measureNow();
    shots.push(...shoot(folder, request.targets, 'before', { env }));
    const pageId = before?.pageIds?.[0] ?? (request.draft.pageFile ? blocksOfPageFile(request.draft.pageFile).pageId : null);
    const applied = evalPage(folder, applyDraft, { tags, links, pageId }, { env });
    if (!applied.ok) throw new BrowserError(`draft: ${applied.error}`, 1, 'eval');
    for (const each of applied.applied ?? []) {
      if (each.stale) notes.push(`--page-file is not the page on screen: ${each.stale.rulesThatDiffer ?? '?'} block CSS rules differ from what the page drew, so the "after" also carries those older rules. Save the page again (ua entity context page <pageId> --app-id <appId> --save) and measure again`);
    }
    evalPage(folder, afterDraw, {}, { env });
    evalPage(folder, settle, { quietMs: 300, capMs: 4000 }, { env });
    const after = measureNow();
    shots.push(...shoot(folder, request.targets, 'after', { env }));
    if (!request.draft.keep) evalPage(folder, undoDraft, {}, { env });
    answer.draft = { applied: applied.applied, kept: Boolean(request.draft.keep) };
    if (after) {
      Object.assign(answer, { url: after.url, viewport: after.viewport, app: after.app, targets: after.targets });
      answer.before = before.targets;
      answer.changed = changes(before, after);
      notes.push(...after.notes);
    }
  } else {
    const now = measureNow();
    if (now) { Object.assign(answer, { url: now.url, viewport: now.viewport, app: now.app, targets: now.targets }); notes.push(...now.notes); }
    shots = shoot(folder, request.targets, 'now', { env });
  }
  if (request.between?.length && answer.targets) {
    answer.between = between(request.between, answer.targets);
  }
  if (request.watch) answer.watch = evalPage(folder, readWatch, {}, { env });
  if (request.fonts || request.files || request.styleTags || request.findCss) {
    Object.assign(answer, evalPage(folder, pageFiles, { fonts: Boolean(request.fonts), files: request.files ?? false, styleTags: Boolean(request.styleTags), findCss: request.findCss ?? null }, { env }));
  }
  if (shots.length) answer.shots = shots;
  for (const t of answer.targets ?? []) if (!t.found) notes.push(`${t.name}: ${t.sel} matched nothing`);
  // A WEB preview with no phone variant lays the page out at its desktop width whatever the window
  // is: only @media rules follow the window. A part wider than the window shows that.
  const vw = answer.viewport?.w ?? 0;
  const wide = (answer.targets ?? []).flatMap((t) => t.items.filter((i) => i.visible && i.box.w > vw + 1).map((i) => `${t.name} ${i.box.w}px`));
  if (vw && wide.length) notes.push(`wider than the ${vw}px window: ${wide.slice(0, 5).join(', ')}. The page did not lay out at this width (a WEB preview with no phone variant keeps its desktop width; only @media rules follow the window), so these numbers are not the phone layout`);
  if (shots.length) notes.push('screenshots are in CSS pixels (1x), whatever --scale open-page used');
  answer.notes = notes;
  if (opened) answer.opened = { url: opened.url, loadedAt: opened.loadedAt };

  let out = null;
  if (values.out) {
    out = path.resolve(values.out);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, `${JSON.stringify(answer, null, 1)}\n`);
  }
  return shortAnswer(answer, request, { out });
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  process.exit(await main(() => runMeasure(process.argv.slice(2))));
}
