// Runs inside the page: each function is sent as its source text (measureSource.mjs), so it uses
// nothing from outside its own body.
// The order of the rules that set one value. Also called in Node, where it is tested.

/**
 * The declarations for one property, most winning first, by the cascade inside the author's
 * styles: `!important` first; then the style attribute; then layers (normal: unlayered last-wins
 * and above every layer, later layers above earlier; important: the reverse); then specificity;
 * then order. Each entry: { important, inline, layer (index or null), specificity, order }.
 */
export function cascadeOrder(entries) {
  const rank = (e) => {
    const layer = e.layer === null || e.layer === undefined ? null : e.layer;
    // Unlayered rules sit above every layer, and !important turns the layer order round.
    const unlayered = e.important ? -1 : 100000;
    let layerRank = unlayered;
    if (layer !== null) layerRank = e.important ? 100000 - layer : layer;
    const spec = e.specificity ?? [0, 0, 0];
    return [
      e.important ? 1 : 0,
      e.inline ? 1 : 0,
      layerRank,
      spec[0],
      spec[1],
      spec[2],
      e.order ?? 0,
    ];
  };
  return [...entries].sort((a, b) => {
    const ra = rank(a);
    const rb = rank(b);
    for (let i = 0; i < ra.length; i++) if (ra[i] !== rb[i]) return rb[i] - ra[i];
    return 0;
  });
}

/** The selector list split at its top-level commas. */
export function splitSelectorList(selector) {
  const parts = [];
  let depth = 0;
  let from = 0;
  const s = String(selector);
  for (let at = 0; at < s.length; at++) {
    const ch = s[at];
    if (ch === '"' || ch === "'") {
      const q = ch;
      at++;
      while (at < s.length && s[at] !== q) {
        if (s[at] === '\\') at++;
        at++;
      }
      continue;
    }
    if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    else if (ch === ',' && depth === 0) {
      parts.push(s.slice(from, at));
      from = at + 1;
    }
  }
  parts.push(s.slice(from));
  return parts.map((p) => p.trim()).filter(Boolean);
}
