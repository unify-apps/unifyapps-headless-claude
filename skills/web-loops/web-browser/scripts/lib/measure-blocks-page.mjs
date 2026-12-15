// What measure-blocks.mjs runs INSIDE the page for steps, drafts and watches, through browser.mjs
// `eval`. Like collectors.mjs, each function is sent as its source text, so it uses nothing from
// outside its own body. The measuring itself (which parts, their boxes and styles, which rule wins)
// is the shared code in lib/measure-blocks, copied from www; `measureSource` there puts the helpers
// (H), the page context (ctx) and its functions (`lib`, with `lib.findParts`) in front of each one.

/** One step done inside the page: focus, blur, scroll, pause or play animations. */
export async function pageStep(ctx, H, opts, lib) {
  let el = null;
  if (opts.sel) {
    const found = lib.findParts(ctx, H, opts.sel);
    if (found.error) return { ok: false, error: found.error };
    el = found.list.find((e) => H.visible(e)) || found.list[0];
    if (!el) return { ok: false, error: `${opts.sel} not found` };
  }
  if (opts.kind === 'focus') { el.focus(); return { ok: ctx.doc.activeElement === el || el.contains(ctx.doc.activeElement) }; }
  if (opts.kind === 'blur') { (el || ctx.doc.activeElement)?.blur?.(); return { ok: true }; }
  if (opts.kind === 'scroll') {
    if (typeof opts.top === 'number') el.scrollTop = opts.top; else el.scrollIntoView({ block: 'center' });
    const asked = Math.round(el.scrollTop);
    // A page can move its own scroll back (a chat keeps to its newest message): read it again once
    // it has had two frames and 300 ms to answer.
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 300))));
    const now = Math.round(el.scrollTop);
    return { ok: true, scrollTop: now, scrollHeight: el.scrollHeight, clientHeight: el.clientHeight, ...(now !== asked ? { note: `the page moved the scroll from ${asked} to ${now} on its own` } : {}) };
  }
  if (opts.kind === 'pauseAnimationsAt') {
    // A scroll-driven animation runs on the scroll, not on time, and refuses a time: it is left alone.
    let held = 0;
    let skipped = 0;
    for (const a of ctx.doc.getAnimations()) {
      if (a.timeline && a.timeline.constructor.name !== 'DocumentTimeline') { skipped++; continue; }
      try { a.pause(); a.currentTime = opts.ms; held++; } catch (error) { skipped++; }
    }
    return { ok: true, held, ...(skipped ? { skipped, note: `${skipped} animation(s) run on scroll, not time, and were left running` } : {}) };
  }
  if (opts.kind === 'playAnimations') { let n = 0; for (const a of ctx.doc.getAnimations()) { if (a.playState === 'paused') { try { a.play(); n++; } catch (error) { /* left as it is */ } } } return { ok: true, played: n }; }
  return { ok: false, error: `unknown step ${opts.kind}` };
}

/** Waits until a condition holds, polling every 100 ms, at most capMs. Never a fixed sleep. */
export async function waitInPage(ctx, H, opts, lib) {
  const cap = opts.capMs || 10000;
  const started = Date.now();
  const holds = () => {
    let el = null;
    if (opts.sel) { const found = lib.findParts(ctx, H, opts.sel); el = found.list.find((e) => H.visible(e)) || null; }
    if (opts.gone) return !el;
    if (opts.sel && !el) return false;
    if (opts.attr) { const v = el.getAttribute(opts.attr[0]); if (opts.attr.length > 1 ? v !== String(opts.attr[1]) : v === null) return false; }
    const body = H.clean((el || ctx.doc.body).innerText);
    if (opts.text && !body.includes(H.clean(opts.text))) return false;
    if (opts.textGone && body.includes(H.clean(opts.textGone))) return false;
    return true;
  };
  while (!holds()) {
    if (Date.now() - started > cap) return { ok: false, ms: Date.now() - started };
    await new Promise((done) => setTimeout(done, 100));
  }
  return { ok: true, ms: Date.now() - started };
}

/**
 * Makes the preview's phone frame (`.mobile-view .device`) fill the window at the asked size, so
 * the page lays out at exactly that width and height. Answers whether there was a frame.
 */
export function fillFrame(ctx, H, opts) {
  const device = ctx.doc.querySelector('.mobile-view .device');
  if (!device) return { frame: false };
  let style = ctx.doc.getElementById('nebula-fill-frame');
  if (!style) { style = ctx.doc.createElement('style'); style.id = 'nebula-fill-frame'; ctx.doc.head.appendChild(style); }
  style.textContent = `.mobile-view{margin:0!important;position:fixed!important;inset:0!important;z-index:2147483000!important;background:#fff!important}
.mobile-view > .device{position:fixed!important;left:0!important;top:0!important;width:${opts.width}px!important;height:${opts.height}px!important;max-width:none!important;max-height:none!important;border:0!important;border-radius:0!important;margin:0!important;box-shadow:none!important;transform:none!important}`;
  return { frame: true, device: H.box(device) };
}

/**
 * Puts draft <style> tags in the page and keeps what it replaced, so `undoDraft` puts it back.
 * opts: { tags: [{ id, text, mode }], links: [href], pageId }.
 */
export function applyDraft(ctx, H, opts) {
  const doc = ctx.doc;
  const win = ctx.win;
  if (win.__nebulaDraftUndo) return { ok: false, error: 'a draft is already in the page; undo it first (measure-blocks --undo-draft)' };
  const undo = [];
  const applied = [];
  const scopeKey = (doc.querySelector('[data-page-scope-key]') || { getAttribute: () => '' }).getAttribute('data-page-scope-key');
  const fill = (text) => text.split('__UA_SCOPE_KEY__').join(scopeKey || '');
  for (const tag of opts.tags) {
    if (tag.mode === 'block-styles') {
      const all = [...doc.querySelectorAll('style')].filter((s) => s.id.startsWith('block-styles-'));
      const el = all.find((s) => opts.pageId && s.id.startsWith(`block-styles-${opts.pageId}`)) || all[0];
      if (!el) { applied.push({ id: 'block-styles', mode: tag.mode, ok: false, error: 'the page has no block-styles tag' }); continue; }
      // The saved page the tag was built from must be the page on screen: built with no draft, it
      // must give the same rules as the tag the page drew. Else the draft would also bring back
      // every other block's older CSS.
      let stale = null;
      if (typeof tag.baseline === 'string') {
        const rulesOf = (sheet) => { const out = []; const walk = (rules) => { for (const r of rules) { out.push((r.selectorText || r.name || r.conditionText || '') + '{' + (r.style ? r.style.cssText : '') + '}'); if (r.cssRules) walk(r.cssRules); } }; walk(sheet.cssRules); return out; };
        try {
          const built = new CSSStyleSheet();
          built.replaceSync(fill(tag.baseline));
          const mine = rulesOf(built);
          const live = rulesOf(el.sheet);
          // Rules on one side only, counted as a multiset, so one added rule is one difference.
          const left = new Map();
          for (const r of live) left.set(r, (left.get(r) || 0) + 1);
          const onlyMine = [];
          for (const r of mine) { if (left.get(r)) left.set(r, left.get(r) - 1); else onlyMine.push(r); }
          const onlyLive = [...left.entries()].flatMap(([r, n]) => Array(n).fill(r));
          const differ = onlyMine.length + onlyLive.length;
          if (differ) stale = { rulesThatDiffer: differ, ofRules: live.length, first: (onlyLive[0] || onlyMine[0] || '').slice(0, 160) };
        } catch (error) { stale = { error: error.message }; }
      }
      undo.push({ id: el.id, text: el.textContent });
      el.textContent = fill(tag.text);
      applied.push({ id: el.id, mode: tag.mode, ok: true, chars: tag.text.length, ...(stale ? { stale } : {}) });
      continue;
    }
    const existing = tag.id ? doc.getElementById(tag.id) : null;
    if (existing && existing.tagName === 'STYLE') {
      undo.push({ id: tag.id, text: existing.textContent });
      existing.textContent = fill(tag.text);
      applied.push({ id: tag.id, mode: 'replace', ok: true, chars: tag.text.length });
    } else {
      const el = doc.createElement('style');
      el.id = tag.id;
      el.textContent = fill(tag.text);
      doc.head.appendChild(el);
      undo.push({ id: tag.id, created: true });
      applied.push({ id: tag.id, mode: 'add', ok: true, chars: tag.text.length, ...(tag.mode === 'replace' ? { note: 'no tag with this id was in the page, so it was added' } : {}) });
    }
  }
  (opts.links || []).forEach((href, index) => {
    const id = `nebula-draft-link-${index + 1}`;
    const el = doc.createElement('link');
    el.rel = 'stylesheet';
    el.href = href;
    el.id = id;
    doc.head.appendChild(el);
    undo.push({ id, created: true });
    applied.push({ id, mode: 'link', ok: true });
  });
  win.__nebulaDraftUndo = undo;
  return { ok: true, applied, scopeKey };
}

/** Puts back what applyDraft replaced and takes out what it added. */
export function undoDraft(ctx) {
  const undo = ctx.win.__nebulaDraftUndo;
  if (!undo) return { undone: 0 };
  for (const each of undo.reverse()) {
    const el = ctx.doc.getElementById(each.id);
    if (!el) continue;
    if (each.created) el.remove(); else el.textContent = each.text;
  }
  delete ctx.win.__nebulaDraftUndo;
  return { undone: undo.length };
}

/**
 * Starts watching targets every `everyMs` for `forMs`: box, display, visibility, opacity, the asked
 * attributes and the first words of text, kept only when one changes. Started BEFORE the steps,
 * so a state that lasts under a second is still caught.
 */
export function startWatch(ctx, H, opts, lib) {
  const win = ctx.win;
  if (win.__nebulaWatch) clearInterval(win.__nebulaWatch.timer);
  const t0 = performance.now();
  const state = { changes: [], last: {}, ticks: 0 };
  const tick = () => {
    state.ticks++;
    const t = Math.round(performance.now() - t0);
    for (const target of opts.targets) {
      const found = lib.findParts(ctx, H, target.sel);
      const el = found.list.find((e) => H.visible(e)) || found.list[0] || null;
      let snap = { present: Boolean(el) };
      if (el) {
        const cs = H.cs(el);
        snap = { present: true, visible: H.visible(el), box: H.box(el), display: cs.display, opacity: cs.opacity };
        for (const a of opts.attrs || []) snap[a] = el.getAttribute(a);
        if (opts.text) snap.text = H.clean(el.innerText).slice(0, 60);
      }
      const key = JSON.stringify(snap);
      if (state.last[target.name] !== key) { state.last[target.name] = key; if (state.changes.length < 2000) state.changes.push({ t, name: target.name, ...snap }); }
    }
    if (performance.now() - t0 > opts.forMs) clearInterval(state.timer);
  };
  tick();
  state.timer = setInterval(tick, Math.max(16, opts.everyMs || 100));
  win.__nebulaWatch = state;
  return { ok: true };
}

/** Stops the watch and answers what changed, in time order. */
export function readWatch(ctx) {
  const state = ctx.win.__nebulaWatch;
  if (!state) return { ok: false, changes: [] };
  clearInterval(state.timer);
  delete ctx.win.__nebulaWatch;
  return { ok: true, ticks: state.ticks, changes: state.changes };
}

/**
 * Fonts the document holds; the stylesheet, script, font and image files the page loaded; and the
 * page's <style id> tags, with the ones that hold a piece of text (did a saved rule reach the page).
 */
export function pageFiles(ctx, H, opts) {
  const out = {};
  if (opts.styleTags || opts.findCss) {
    const tags = [...ctx.doc.querySelectorAll('style')].map((s, index) => ({ id: s.id || null, index, chars: s.textContent.length, where: s.parentElement ? s.parentElement.tagName.toLowerCase() : null, text: s.textContent }));
    if (opts.styleTags) out.styleTags = tags.filter((t) => t.id).map(({ id, chars, where }) => ({ id, chars, where }));
    if (opts.findCss) out.foundIn = tags.filter((t) => t.text.includes(opts.findCss)).map(({ id, index, chars }) => ({ id: id || `<style> ${index}`, chars }));
  }
  if (opts.fonts) {
    const seen = new Map();
    for (const f of ctx.doc.fonts) {
      const key = `${f.family}|${f.weight}|${f.style}`;
      if (!seen.has(key) || f.status === 'loaded') seen.set(key, { family: f.family.replace(/^["']|["']$/gu, ''), weight: f.weight, style: f.style, status: f.status });
    }
    out.fonts = [...seen.values()].sort((a, b) => a.family.localeCompare(b.family)).slice(0, 120);
  }
  if (opts.files) {
    // By the file's name first (a preloaded font comes in through a <link>), then by who asked for it.
    const kind = (e) => (/\.(woff2?|ttf|otf)(\?|$)/u.test(e.name) || /fonts\.gstatic/u.test(e.name) ? 'font' : /\.css(\?|$)/u.test(e.name) || /fonts\.googleapis/u.test(e.name) ? 'css'
      : /\.m?js(\?|$)/u.test(e.name) ? 'js' : /\.(png|jpe?g|gif|svg|webp|avif)(\?|$)/u.test(e.name) ? 'image'
        : e.initiatorType === 'script' ? 'js' : e.initiatorType === 'img' ? 'image' : e.initiatorType === 'link' || e.initiatorType === 'css' ? 'css' : null);
    const want = opts.files === true ? ['css', 'js', 'font'] : String(opts.files).split(',');
    // A file from another site without Timing-Allow-Origin reports no size; that is null, not 0.
    const size = (e) => { const bytes = e.transferSize || e.encodedBodySize || 0; return bytes ? Math.round(bytes / 102.4) / 10 : null; };
    const all = performance.getEntriesByType('resource').map((e) => ({ e, k: kind(e) })).filter((x) => x.k && want.includes(x.k)).map(({ e, k }) => ({
      kind: k, host: (() => { try { return new URL(e.name).host; } catch (error) { return null; } })(), path: H.pathOnly(e.name), status: e.responseStatus || null, kb: size(e), ms: Math.round(e.duration),
    }));
    const cap = 150;
    out.files = all.slice(0, cap);
    if (all.length > cap) out.filesCut = `${all.length - cap} more files not listed; ask for one kind (files: "font")`;
    out.failed = all.filter((f) => f.status >= 400);
  }
  return out;
}
