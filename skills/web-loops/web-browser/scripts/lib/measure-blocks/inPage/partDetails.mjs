// Runs inside the page: each function is sent as its source text (measureSource.mjs), so it uses
// nothing from outside its own body.
// What measureTargets reads about one element beyond its box and computed style.

/** A short name for an element: its block id, its data-dx or data-test-id, else tag#id.class. */
export function partLabel(el) {
  return (
    el.getAttribute('data-block-id') ||
    (el.getAttribute('data-dx')
      ? `[data-dx~=${el.getAttribute('data-dx').split(' ')[0]}]`
      : null) ||
    (el.getAttribute('data-test-id')
      ? `[data-test-id=${el.getAttribute('data-test-id')}]`
      : null) ||
    `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${[...el.classList]
      .slice(0, 2)
      .map((c) => `.${c}`)
      .join('')}`
  );
}

/** CSS variables on `el` by name, or by prefix when a name ends in `*`. */
export function varsOf(ctx, H, sheetRules, el, asked) {
  const cs = H.cs(el);
  const out = {};
  let custom = null;
  const customNames = () => {
    if (custom) return custom;
    const names = new Set();
    for (const rule of sheetRules.list)
      for (let i = 0; i < rule.style.length; i++)
        if (rule.style[i].startsWith('--')) names.add(rule.style[i]);
    custom = [...names];
    return custom;
  };
  for (const raw of asked) {
    const each = raw.startsWith('--') ? raw : `--${raw}`;
    const names = each.endsWith('*')
      ? customNames().filter((n) => n.startsWith(each.slice(0, -1)))
      : [each];
    for (const name of names.slice(0, 80)) out[name] = cs.getPropertyValue(name).trim();
  }
  return out;
}

/** ::before, ::after and the rest: whether each is drawn, and its content, size and colours. */
export function pseudoOf(ctx, H, el, list) {
  const KEYS = [
    'content',
    'display',
    'position',
    'top',
    'left',
    'width',
    'height',
    'color',
    'background-color',
    'background-image',
    'font-family',
    'font-size',
    'opacity',
    'transform',
  ];
  const out = {};
  for (const p of list) {
    let name = `::${p}`;
    if (p.startsWith(':')) name = p.startsWith('::') ? p : `:${p}`;
    const cs = ctx.win.getComputedStyle(el, name);
    if (!cs || cs.content === 'none' || cs.content === 'normal') {
      out[name] = { drawn: false };
      continue;
    }
    if (!H.visible(el)) {
      out[name] = { drawn: false, why: 'the part itself is hidden', content: cs.content };
      continue;
    }
    const v = {};
    for (const k of KEYS) v[k] = cs.getPropertyValue(k).trim();
    v['background-image'] = v['background-image'].slice(0, 160);
    out[name] = { drawn: true, ...v };
  }
  return out;
}

/** The text, each line's box, the scroll sizes, and whether it is clipped or cut with an ellipsis. */
export function textOf(ctx, H, el) {
  const lines = [];
  const walker = ctx.doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node && lines.length < 200; node = walker.nextNode()) {
    if (!node.textContent.trim()) continue;
    const range = ctx.doc.createRange();
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) {
      if (rect.width < 0.5) continue;
      const line = lines.find((l) => Math.abs(l.top - rect.top) < 3);
      if (line) {
        line.left = Math.min(line.left, rect.left);
        line.right = Math.max(line.right, rect.right);
        line.bottom = Math.max(line.bottom, rect.bottom);
      } else lines.push({ top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right });
    }
  }
  lines.sort((a, b) => a.top - b.top);
  const cs = H.cs(el);
  const round = (n) => Math.round(n * 10) / 10;
  return {
    text: H.clean(el.innerText || el.textContent).slice(0, 160),
    lines: lines.length,
    lineBoxes: lines.slice(0, 20).map((l) => ({
      y: round(l.top),
      h: round(l.bottom - l.top),
      x: round(l.left),
      w: round(l.right - l.left),
    })),
    scroll: {
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      scrollTop: round(el.scrollTop),
    },
    clipped: el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1,
    ellipsis: cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth,
    lineClamp: cs.webkitLineClamp && cs.webkitLineClamp !== 'none' ? cs.webkitLineClamp : undefined,
  };
}

/** The element's HTML, svg paths and style tags cut out. */
export function htmlOf(el, cap) {
  return el.outerHTML
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/giu, '<svg/>')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/giu, '<style/>')
    .replace(/\s(d|points)="[^"]{60,}"/gu, ' $1="…"')
    .slice(0, cap);
}

/** Each parent up to the page root: its box, display, size, spacing and overflow. */
export function parentsOf(ctx, H, lib, el, origin, depth) {
  const KEYS = [
    'display',
    'position',
    'width',
    'height',
    'padding',
    'margin',
    'gap',
    'overflow',
    'flex-direction',
    'align-items',
    'justify-content',
    'background-color',
    'z-index',
  ];
  const out = [];
  let n = el.parentElement;
  for (let i = 0; n && i < depth; i++, n = n.parentElement) {
    const cs = H.cs(n);
    const picked = {};
    for (const k of KEYS) picked[k] = cs.getPropertyValue(k).trim();
    out.push({
      part: lib.partLabel(n),
      ...(n.getAttribute('data-block-type') ? { type: n.getAttribute('data-block-type') } : {}),
      cls:
        String(
          n.className && n.className.baseVal !== undefined ? n.className.baseVal : n.className,
        ).slice(0, 80) || undefined,
      box: H.box(n),
      at: H.box(n, origin),
      ...picked,
    });
    if (n.hasAttribute('data-page-id')) break;
  }
  return out;
}

/** The space between each pair of visible children, in reading order. */
export function gapsOf(ctx, H, lib, el, origin) {
  const round = (n) => Math.round(n * 10) / 10;
  const kids = [...el.children]
    .filter((k) => H.visible(k))
    .map((k) => ({ part: lib.partLabel(k), box: H.box(k, origin) }))
    .sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x);
  const out = [];
  for (let i = 1; i < kids.length; i++) {
    const a = kids[i - 1].box;
    const b = kids[i].box;
    out.push({
      from: kids[i - 1].part,
      to: kids[i].part,
      below: round(b.y - (a.y + a.h)),
      right: round(b.x - (a.x + a.w)),
    });
  }
  return { children: kids.length, gaps: out.slice(0, 60) };
}
