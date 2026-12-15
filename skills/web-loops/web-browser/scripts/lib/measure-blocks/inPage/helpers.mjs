// Runs inside the page: each function is sent as its source text (measureSource.mjs), so it uses
// nothing from outside its own body.
// Every in-page function's `H`.

/** Helpers every collector gets as `H`. */
export function helpers() {
  const round = (n) => Math.round(n * 10) / 10;
  const clean = (t) =>
    String(t || '')
      .replace(/\s+/g, ' ')
      .trim();
  const text = (el, max) => clean(el.innerText || el.textContent).slice(0, max || 60);
  const cs = (el) => (el.ownerDocument.defaultView || window).getComputedStyle(el);
  const visible = (el) => {
    if (!el || !el.getBoundingClientRect) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    const s = cs(el);
    if (s.visibility === 'hidden' || s.display === 'none') return false;
    let n = el;
    for (let depth = 0; n && n.nodeType === 1 && depth < 30; depth++, n = n.parentElement)
      if (Number(cs(n).opacity) === 0) return false;
    return true;
  };
  const box = (el, origin) => {
    const r = el.getBoundingClientRect();
    const o = origin || { x: 0, y: 0 };
    return { x: round(r.left - o.x), y: round(r.top - o.y), w: round(r.width), h: round(r.height) };
  };
  const block = (el) => {
    const b = el.closest('[data-block-id]');
    return b
      ? {
          blockId: b.getAttribute('data-block-id'),
          blockType: b.getAttribute('data-block-type') || null,
        }
      : { blockId: null, blockType: null };
  };
  const SIG = [
    'backgroundColor',
    'color',
    'borderTopColor',
    'borderRightColor',
    'borderBottomColor',
    'borderLeftColor',
    'borderTopWidth',
    'boxShadow',
    'outlineStyle',
    'outlineWidth',
    'outlineColor',
    'outlineOffset',
    'textDecorationLine',
    'opacity',
    'transform',
    'filter',
    'backgroundImage',
  ];
  const sig = (el) => {
    const s = cs(el);
    const out = {};
    for (const key of SIG) out[key] = s[key];
    return out;
  };
  const sigPair = (el) => {
    const b = el.closest('[data-block-id]');
    return { el: sig(el), block: b && b !== el ? sig(b) : null };
  };
  const IMPLICIT = {
    A: 'link',
    BUTTON: 'button',
    SELECT: 'combobox',
    TEXTAREA: 'textbox',
    SUMMARY: 'button',
    IMG: 'img',
    NAV: 'navigation',
    MAIN: 'main',
    H1: 'heading',
    H2: 'heading',
    H3: 'heading',
    H4: 'heading',
    H5: 'heading',
    H6: 'heading',
  };
  const role = (el) => {
    const own = (el.getAttribute('role') || '').trim().split(/\s+/)[0];
    if (own) return own;
    if (el.tagName === 'INPUT') {
      const type = (el.getAttribute('type') || 'text').toLowerCase();
      return (
        {
          checkbox: 'checkbox',
          radio: 'radio',
          range: 'slider',
          number: 'spinbutton',
          search: 'searchbox',
          button: 'button',
          submit: 'button',
          reset: 'button',
          image: 'button',
        }[type] || 'textbox'
      );
    }
    if (el.tagName === 'A' && !el.hasAttribute('href')) return 'generic';
    return IMPLICIT[el.tagName] || 'generic';
  };
  const name = (el) =>
    clean(
      el.getAttribute('aria-label') ||
        el.getAttribute('title') ||
        el.getAttribute('alt') ||
        el.getAttribute('placeholder') ||
        text(el, 40),
    ).slice(0, 40);
  const ownText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  // A URL without its host and query (they may carry a signed token); a data: URI as its type only.
  const pathOnly = (u) => {
    try {
      const url = new URL(u, location.href);
      return url.protocol === 'data:' ? `data:${url.pathname.split(/[;,]/)[0]}` : url.pathname;
    } catch (error) {
      return null;
    }
  };
  return {
    round,
    clean,
    text,
    cs,
    visible,
    box,
    block,
    sig,
    sigPair,
    role,
    name,
    ownText,
    pathOnly,
  };
}
