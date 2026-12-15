// Runs inside the page: each function is sent as its source text (measureSource.mjs), so it uses
// nothing from outside its own body.
// Every in-page function's `ctx`, the waits, and which elements a part names.
//
// UnifyApps DOM this relies on: the page root carries `data-page-id`; every block root carries
// `data-block-id` (and `data-block-type`); the app's theme root is `.interface-theme`.

/**
 * Where the page is: the document that holds the page root (`data-page-id`) with the most
 * blocks — the top document, or a same-origin iframe's — and the app root around it.
 */
export function pageContext(H) {
  const frames = [...document.querySelectorAll('iframe')];
  const docs = [{ doc: document, frame: null }];
  for (const frame of frames) {
    try {
      if (frame.contentDocument) docs.push({ doc: frame.contentDocument, frame });
    } catch (error) {
      /* another origin */
    }
  }
  let best = null;
  for (const entry of docs) {
    const all = [...entry.doc.querySelectorAll('[data-page-id]')];
    const roots = all.filter((r) => !all.some((other) => other !== r && other.contains(r)));
    const blocks = roots.reduce((n, r) => n + r.querySelectorAll('[data-block-id]').length, 0);
    if (!best || blocks > best.blocks) best = { ...entry, roots, blocks };
  }
  const doc = best.doc;
  const roots = best.roots;
  const appRoot = roots.length ? roots[0].closest('.interface-theme') || roots[0] : doc.body;
  return {
    doc,
    win: doc.defaultView || window,
    roots,
    appRoot,
    blocks: best.blocks,
    pageIds: [...new Set(roots.map((r) => r.getAttribute('data-page-id')))],
    inFrame: Boolean(best.frame),
    frameIndex: best.frame ? frames.indexOf(best.frame) : -1,
    inPage: (el) => roots.some((r) => r.contains(el)),
    inApp: (el) => appRoot.contains(el),
  };
}

/** Waits until the page stops changing (no DOM mutation for quietMs), at most capMs. */
export async function settle(ctx, H, opts) {
  const quietMs = opts.quietMs || 500;
  const capMs = opts.capMs || 8000;
  const started = Date.now();
  let last = Date.now();
  const observer = new MutationObserver(() => {
    last = Date.now();
  });
  observer.observe(ctx.doc.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true,
  });
  while (Date.now() - last < quietMs && Date.now() - started < capMs) {
    // oxlint-disable-next-line no-await-in-loop -- polling until the page is quiet
    await new Promise((done) => setTimeout(done, 100));
  }
  observer.disconnect();
  return {
    ms: Date.now() - started,
    settled: Date.now() - last >= quietMs,
    blocks: ctx.blocks,
    pageIds: ctx.pageIds,
    inFrame: ctx.inFrame,
    frameIndex: ctx.frameIndex,
    viewport: { w: window.innerWidth, h: window.innerHeight },
  };
}

/** Waits for fonts and two frames, so new rules and fonts have drawn. */
export async function afterDraw(ctx) {
  try {
    await Promise.race([ctx.doc.fonts.ready, new Promise((done) => setTimeout(done, 3000))]);
  } catch (error) {
    /* no font API */
  }
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  return { ok: true };
}

/** A block id alone means that block; anything else is a CSS selector. */
export function selectorOf(target) {
  const text = String(target ?? '').trim();
  return /^b_[\w-]+$|^(root|header|footer)_id$/u.test(text) ? `[data-block-id="${text}"]` : text;
}

/**
 * Every element a part names, in document order. A part is a block id (`b_X`), `text:<words>` (the
 * innermost visible elements whose text, aria-label or placeholder holds the words, for a part
 * found by what it shows), or a CSS selector. Answers { list } or { error } for a bad selector.
 */
export function findParts(ctx, H, part) {
  const text = String(part ?? '').trim();
  if (text.startsWith('text:')) {
    const want = H.clean(text.slice(5)).toLowerCase();
    const says = (el) =>
      [
        el.innerText,
        el.getAttribute('aria-label'),
        el.getAttribute('placeholder'),
        el.getAttribute('data-placeholder'),
      ].some((v) => v && H.clean(v).toLowerCase().includes(want));
    const hits = [...ctx.doc.body.querySelectorAll('*')].filter((el) => H.visible(el) && says(el));
    return { list: hits.filter((el) => !hits.some((other) => other !== el && el.contains(other))) };
  }
  const selector = /^b_[\w-]+$|^(root|header|footer)_id$/u.test(text)
    ? `[data-block-id="${text}"]`
    : text;
  try {
    return { list: [...ctx.doc.querySelectorAll(selector)] };
  } catch (error) {
    return { list: [], error: `bad selector ${selector}: ${error.message}` };
  }
}

/**
 * Where a step or a shot acts: the first visible match of the part (else the first match), as a
 * CSS path of tag and :nth-of-type from <body>. No attribute is added, so a part the page draws
 * again (a rich-text editor does, on any attribute change) is still found by the same path.
 */
export function locateTarget(ctx, H, opts, lib) {
  const found = lib.findParts(ctx, H, opts.sel);
  if (found.error) return { found: 0, error: found.error };
  const el = found.list.find((e) => H.visible(e)) || found.list[0];
  if (!el) return { found: 0 };
  const steps = [];
  for (let n = el; n && n !== ctx.doc.body && n.parentElement; n = n.parentElement) {
    const same = [...n.parentElement.children].filter((c) => c.tagName === n.tagName);
    steps.unshift(`${n.tagName.toLowerCase()}:nth-of-type(${same.indexOf(n) + 1})`);
  }
  return {
    found: found.list.length,
    visible: H.visible(el),
    path: `body > ${steps.join(' > ')}`,
    inFrame: ctx.inFrame,
    frameIndex: ctx.frameIndex,
  };
}
