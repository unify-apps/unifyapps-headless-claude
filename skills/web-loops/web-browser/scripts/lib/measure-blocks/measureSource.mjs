// The one copy of the code that measures parts of a UnifyApps page. preview_page_draft runs it in
// its own browser, and the UnifyApps Headless plugin copies this folder for its measure-blocks.mjs,
// which runs it in the person's browser; a change here reaches the plugin through its sync script.
import { cascadeOrder, splitSelectorList } from './inPage/cascadeOrder.mjs';
import { rulesFor } from './inPage/cssRules.mjs';
import { helpers } from './inPage/helpers.mjs';
import { measureTargets } from './inPage/measureTargets.mjs';
import {
  afterDraw,
  findParts,
  locateTarget,
  pageContext,
  selectorOf,
  settle,
} from './inPage/pageContext.mjs';
import {
  gapsOf,
  htmlOf,
  parentsOf,
  partLabel,
  pseudoOf,
  textOf,
  varsOf,
} from './inPage/partDetails.mjs';
import { flattenRules } from './inPage/sheetRules.mjs';
import { specificity } from './inPage/specificity.mjs';

/** The computed keys a target gets when it names none. */
export const STYLE_KEYS = [
  'display',
  'position',
  'width',
  'height',
  'padding',
  'margin',
  'gap',
  'font-size',
  'font-weight',
  'line-height',
  'font-family',
  'color',
  'background-color',
  'border-radius',
  'border',
  'box-shadow',
  'opacity',
  'overflow',
  'z-index',
];

const LIB = {
  specificity,
  cascadeOrder,
  splitSelectorList,
  selectorOf,
  findParts,
  flattenRules,
  rulesFor,
  partLabel,
  varsOf,
  pseudoOf,
  textOf,
  htmlOf,
  parentsOf,
  gapsOf,
};

/** The in-page functions a caller runs by name with `measureSource`. */
export const PAGE_TASKS = { measureTargets, locateTarget, settle, afterDraw };

/**
 * The source of one evaluation in the page: the helpers (H), the page context (ctx) and every
 * function above as `lib`, then `fn(ctx, H, opts, lib)`. `fn` is one of PAGE_TASKS or any function
 * that, like them, uses nothing from outside its own body.
 */
export function measureSource(fn, opts = {}) {
  const lib = Object.entries(LIB)
    .map(([name, each]) => `${name}: (${each})`)
    .join(', ');
  return `async () => { const H = (${helpers})(); const ctx = (${pageContext})(H); const lib = { ${lib} }; return await (${fn})(ctx, H, ${JSON.stringify(opts)}, lib); }`;
}

/** The space from a's box to b's: positive when b is below or to the right of a. */
export function spaceBetween(a, b) {
  const r = (n) => Math.round(n * 10) / 10;
  const out = {
    below: r(b.y - (a.y + a.h)),
    right: r(b.x - (a.x + a.w)),
    centreDx: r(b.x + b.w / 2 - (a.x + a.w / 2)),
    centreDy: r(b.y + b.h / 2 - (a.y + a.h / 2)),
  };
  const inside = (o, i) =>
    i.x >= o.x - 0.5 &&
    i.y >= o.y - 0.5 &&
    i.x + i.w <= o.x + o.w + 0.5 &&
    i.y + i.h <= o.y + o.h + 0.5;
  // One inside the other: the space from the inner one to each edge of the outer one.
  const inset = (o, i) => ({
    top: r(i.y - o.y),
    right: r(o.x + o.w - i.x - i.w),
    bottom: r(o.y + o.h - i.y - i.h),
    left: r(i.x - o.x),
  });
  if (inside(a, b)) out.bInsideA = inset(a, b);
  else if (inside(b, a)) out.aInsideB = inset(b, a);
  return out;
}

/** Every leaf that differs between two measures of the same targets: [{ target, path, before, after }]. */
export function changes(before, after) {
  const out = [];
  const walk = (a, b, at, target) => {
    if (a !== null && b !== null && typeof a === 'object' && typeof b === 'object') {
      for (const key of new Set([...Object.keys(a), ...Object.keys(b)]))
        walk(a[key], b[key], at ? `${at}.${key}` : key, target);
      return;
    }
    if (JSON.stringify(a) !== JSON.stringify(b))
      out.push({ target, path: at, before: a ?? null, after: b ?? null });
  };
  for (const t of after.targets) {
    const was = before.targets.find((each) => each.name === t.name);
    if (!was) continue;
    walk({ found: was.found, items: was.items }, { found: t.found, items: t.items }, '', t.name);
  }
  return out;
}

/** The space between each named pair, from the first item of each target. */
export function between(pairs, targets) {
  return pairs.map(([a, b]) => {
    const ia = targets.find((t) => t.name === a)?.items[0];
    const ib = targets.find((t) => t.name === b)?.items[0];
    return {
      from: a,
      to: b,
      ...(ia && ib ? spaceBetween(ia.box, ib.box) : { missing: !ia ? a : b }),
    };
  });
}
