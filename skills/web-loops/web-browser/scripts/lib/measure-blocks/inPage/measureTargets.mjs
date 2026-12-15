// Runs inside the page: each function is sent as its source text (measureSource.mjs), so it uses
// nothing from outside its own body.

/**
 * Measures each target: { name, sel, styles, parents, gaps, text, vars, pseudo, rules, html, all,
 * limit, nth, within, root }. `opts.styleKeys` are the computed keys read when a target names none.
 */
export function measureTargets(ctx, H, opts, lib) {
  const win = ctx.win;
  const r1 = (n) => Math.round(n * 10) / 10;
  const toKebab = (k) =>
    k.startsWith('--') ? k : k.replace(/[A-Z]/gu, (c) => `-${c.toLowerCase()}`);
  const notes = [];
  const query = (part) => {
    const found = lib.findParts(ctx, H, part);
    if (found.error) notes.push(found.error);
    return found.list;
  };
  // A value past 160 characters (a long font stack) is cut, so a reply stays small.
  const pick = (cs, keys) => {
    const out = {};
    for (const k of keys) {
      const v = cs.getPropertyValue(toKebab(k)).trim();
      out[k] = v.length > 160 ? `${v.slice(0, 160)}…` : v;
    }
    return out;
  };
  let sheetRules = null;
  const rules = () => (sheetRules ??= lib.flattenRules(ctx, H, lib));
  const pseudoName = (p) => {
    if (!p.startsWith(':')) return `::${p}`;
    return p.startsWith('::') ? p : `:${p}`;
  };

  const appBox = ctx.appRoot.getBoundingClientRect();
  const targets = [];
  for (const t of opts.targets) {
    const selector = String(t.sel).startsWith('text:') ? t.sel : lib.selectorOf(t.sel);
    const all = query(t.sel);
    const limit = t.all ? Math.min(t.limit || 20, 50) : 1;
    let rootEl = null;
    if (t.root) {
      rootEl = query(t.root)[0] || null;
      if (!rootEl)
        notes.push(`${t.name}: root ${t.root} not found; positions are from the app's top-left`);
    }
    const ob = (rootEl || ctx.appRoot).getBoundingClientRect();
    const origin = { x: ob.left, y: ob.top };
    let pool = all;
    if (t.within) {
      const box = query(t.within).find((el) => H.visible(el));
      if (!box) notes.push(`${t.name}: within ${t.within} not found`);
      pool = box ? all.filter((el) => box !== el && box.contains(el)) : [];
    }
    const shown = pool.filter((el) => H.visible(el));
    // `all` gives every match, hidden ones too, in page order; otherwise the first visible match
    // (or the nth one), else the first match.
    let chosen = (shown.length ? shown : pool).slice(0, 1);
    if (typeof t.nth === 'number') chosen = [shown[t.nth] || pool[t.nth]].filter(Boolean);
    if (t.all) chosen = pool.slice(0, limit);
    const items = chosen.map((el) => {
      const cs = H.cs(el);
      const box = H.box(el);
      const item = {
        part: lib.partLabel(el),
        visible: H.visible(el),
        box,
        at: H.box(el, origin),
        centre: { x: r1(box.x + box.w / 2), y: r1(box.y + box.h / 2) },
        toEdges: {
          right: r1(win.innerWidth - box.x - box.w),
          bottom: r1(win.innerHeight - box.y - box.h),
        },
      };
      if (t.styles !== false)
        item.styles = pick(cs, t.styles && t.styles.length ? t.styles : opts.styleKeys);
      if (t.parents)
        item.parents = lib.parentsOf(
          ctx,
          H,
          lib,
          el,
          origin,
          typeof t.parents === 'number' ? t.parents : 8,
        );
      if (t.gaps) Object.assign(item, lib.gapsOf(ctx, H, lib, el, origin));
      if (t.text) item.text = lib.textOf(ctx, H, el);
      if (t.vars && t.vars.length) item.vars = lib.varsOf(ctx, H, rules(), el, t.vars);
      if (t.pseudo && t.pseudo.length) item.pseudo = lib.pseudoOf(ctx, H, el, t.pseudo);
      if (t.rules && t.rules.length) {
        item.rules = lib.rulesFor(ctx, H, lib, rules(), el, t.rules, null);
        for (const p of t.pseudo || []) {
          const name = pseudoName(p);
          if (item.pseudo && item.pseudo[name] && item.pseudo[name].drawn)
            item.pseudo[name].rules = lib.rulesFor(ctx, H, lib, rules(), el, t.rules, name);
        }
      }
      if (t.html) item.html = lib.htmlOf(el, typeof t.html === 'number' ? t.html : 1500);
      return item;
    });
    targets.push({
      name: t.name,
      sel: selector,
      found: all.length,
      visible: shown.length,
      ...(all.length > limit ? { shown: limit } : {}),
      items,
    });
  }
  const unreadable = sheetRules ? sheetRules.unreadable : [];
  if (unreadable.length)
    notes.push(
      `${unreadable.length} stylesheet(s) from another site could not be read, so their rules are missing: ${unreadable.slice(0, 5).join(', ')}`,
    );
  return {
    url: location.href,
    viewport: { w: win.innerWidth, h: win.innerHeight, scale: win.devicePixelRatio },
    app: { x: r1(appBox.left), y: r1(appBox.top), w: r1(appBox.width), h: r1(appBox.height) },
    pageIds: ctx.pageIds,
    targets,
    notes,
  };
}
