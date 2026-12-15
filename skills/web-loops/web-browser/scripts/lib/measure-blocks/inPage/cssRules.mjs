// Runs inside the page: each function is sent as its source text (measureSource.mjs), so it uses
// nothing from outside its own body.
// Which rules set a value on one element, most winning first.

/**
 * For each property, every rule that sets it on `el` (or on its `pseudo`), most winning first,
 * with wins:true when the first one's value is the computed value. `sheetRules` is flattenRules'.
 */
export function rulesFor(ctx, H, lib, sheetRules, el, props, pseudo) {
  const toKebab = (k) =>
    k.startsWith('--') ? k : k.replace(/[A-Z]/gu, (c) => `-${c.toLowerCase()}`);
  const matchedParts = (selector) => {
    const out = [];
    for (const part of lib.splitSelectorList(selector)) {
      let probe = part;
      if (pseudo) {
        const want = pseudo.replace(/^:+/u, '');
        const re = new RegExp(`::?${want}\\s*$`, 'u');
        if (!re.test(part)) continue;
        probe = part.replace(re, '') || '*';
      } else if (
        /::?(before|after|first-line|first-letter|placeholder|marker|selection|backdrop)\b/u.test(
          part.replace(/:is\([^)]*\)/gu, ''),
        )
      )
        continue;
      try {
        if (el.matches(probe)) out.push(part);
      } catch (error) {
        /* a selector the engine reads but matches() does not take */
      }
    }
    return out;
  };
  // The shorthands that can set `prop`. A name that is not a property reads empty, so a loose list is safe.
  const shorthandsOf = (prop) => {
    if (/^border-(top|bottom)-(left|right)-radius$/u.test(prop)) return ['border-radius'];
    const parts = prop.split('-');
    const out = [];
    for (let n = parts.length - 1; n >= 1; n--) out.push(parts.slice(0, n).join('-'));
    const side = /^border-(top|right|bottom|left)-(width|style|color)$/u.exec(prop);
    if (side) out.push(`border-${side[2]}`);
    if (/^(top|right|bottom|left)$/u.test(prop)) out.push('inset');
    if (/^(padding|margin)-(top|bottom)$/u.test(prop)) out.push(`${parts[0]}-block`);
    if (/^(padding|margin)-(left|right)$/u.test(prop)) out.push(`${parts[0]}-inline`);
    const extra = {
      'row-gap': ['gap'],
      'column-gap': ['gap'],
      'overflow-x': ['overflow'],
      'overflow-y': ['overflow'],
      'flex-grow': ['flex'],
      'flex-shrink': ['flex'],
      'flex-basis': ['flex'],
    };
    return [...new Set([...out, ...(extra[prop] || [])])];
  };
  const norm = (v) =>
    String(v)
      .replace(/\s*!important\s*$/u, '')
      .replace(/\s+/gu, ' ')
      .trim()
      .toLowerCase();
  const cs = pseudo ? ctx.win.getComputedStyle(el, pseudo) : H.cs(el);
  const out = {};
  for (const raw of props) {
    const prop = toKebab(raw);
    const entries = [];
    for (const rule of sheetRules.list) {
      // A longhand under a shorthand that holds a var() reads empty until it is worked out, so the
      // shorthand that would set it counts too, named in `via`.
      let value = rule.style.getPropertyValue(prop);
      let via = null;
      if (!value) {
        for (const short of shorthandsOf(prop)) {
          const v = rule.style.getPropertyValue(short);
          if (v) {
            value = v;
            via = short;
            break;
          }
        }
      }
      if (!value) continue;
      const parts = matchedParts(rule.selector);
      if (!parts.length) continue;
      const spec = parts
        .map((p) => lib.specificity(p))
        .reduce((best, each) =>
          each[0] > best[0] ||
          (each[0] === best[0] && (each[1] > best[1] || (each[1] === best[1] && each[2] > best[2])))
            ? each
            : best,
        );
      entries.push({
        sheet: rule.sheet,
        selector: parts.join(', ').slice(0, 220),
        value: value.trim().slice(0, 200),
        ...(via ? { via } : {}),
        important: rule.style.getPropertyPriority(via || prop) === 'important',
        specificity: spec,
        layer: rule.layer,
        ...(rule.layer !== null ? { layerName: sheetRules.layers[rule.layer] } : {}),
        ...(rule.media ? { media: rule.media.slice(0, 120) } : {}),
        order: rule.order,
        inline: false,
      });
    }
    if (!pseudo && el.style && el.style.getPropertyValue(prop)) {
      entries.push({
        sheet: 'style attribute',
        selector: null,
        value: el.style.getPropertyValue(prop).trim().slice(0, 200),
        important: el.style.getPropertyPriority(prop) === 'important',
        specificity: [0, 0, 0],
        layer: null,
        order: Infinity,
        inline: true,
      });
    }
    const sorted = lib.cascadeOrder(entries);
    const computed = cs.getPropertyValue(prop).trim();
    const top = sorted[0];
    const same = top ? norm(top.value) === norm(computed) : null;
    const limit = 12;
    out[prop] = {
      computed,
      rules: sorted.slice(0, limit).map((e, i) => ({
        sheet: e.sheet,
        selector: e.selector,
        value: e.value,
        ...(e.via ? { via: e.via } : {}),
        important: e.important || undefined,
        specificity: e.inline ? 'inline' : e.specificity.join(','),
        ...(e.layerName ? { layer: e.layerName } : {}),
        ...(e.media ? { media: e.media } : {}),
        ...(i === 0 ? { wins: same ? true : null } : {}),
      })),
      ...(sorted.length > limit ? { more: sorted.length - limit } : {}),
      ...(top && !same
        ? {
            note: 'not confirmed: the first rule wins by the cascade, but its value is written differently from the computed one',
          }
        : {}),
      ...(!top ? { note: 'no rule sets it: the value is inherited or the default' } : {}),
    };
  }
  return out;
}
