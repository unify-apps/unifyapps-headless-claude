// The short answer a reader takes in without a script: one line per measured part, holding only
// what that part asked for. measure-blocks.mjs in the UnifyApps Headless plugin answers in the same
// lines, from this copy.

const cut = (text, n) =>
  String(text).length > n ? `${String(text).slice(0, n - 1)}…` : String(text);
const boxText = (b) => `${b.w}x${b.h} at ${b.x},${b.y}`;
// React's per-render ids (`__r_8_`) in a tag id or a scope key differ between two draws of one page.
const withoutRenderIds = (text) => String(text ?? '').replace(/__r_[0-9a-z]+_/gu, '');

function ruleText(key, explained) {
  const [top, ...rest] = explained.rules;
  if (!top) return `${key} ${explained.computed}: no rule sets it (inherited or default)`;
  const more = rest.length + (explained.more ?? 0);
  const how = [top.specificity, top.important ? '!important' : '', top.via ? `via ${top.via}` : '']
    .filter(Boolean)
    .join(', ');
  return `${key} ${explained.computed} from ${withoutRenderIds(top.sheet)} ${cut(withoutRenderIds(top.selector), 90)} (${how})${top.wins === true ? '' : ' [winner not confirmed]'}${more ? `, ${more} more rule(s)` : ''}`;
}

/** One line for one measured element: its box, then each thing its target asked for. */
export function partLine(item) {
  const parts = [`${item.part}${item.visible ? '' : ' (hidden)'} ${boxText(item.box)}`];
  const styles = Object.entries(item.styles ?? {});
  if (styles.length) parts.push(styles.map(([k, v]) => `${k}: ${cut(v, 60)}`).join(', '));
  for (const [key, explained] of Object.entries(item.rules ?? {}))
    parts.push(ruleText(key, explained));
  if (item.parents) {
    parts.push(
      `parents: ${item.parents
        .slice(0, 6)
        .map(
          (p) =>
            `${p.part} ${p.box.w}x${p.box.h}${p.display && p.display !== 'block' ? ` ${p.display}` : ''}`,
        )
        .join(' < ')}`,
    );
  }
  if (item.gaps)
    parts.push(
      `gaps below: ${item.gaps.map((g) => g.below).join(', ') || 'none'} (${item.children} children)`,
    );
  if (item.text) {
    const t = item.text;
    parts.push(
      `text: ${t.lines} line(s)${t.clipped ? ', clipped' : ''}${t.ellipsis ? ', ellipsis' : ''} "${cut(t.text, 50)}"`,
    );
  }
  if (item.vars)
    parts.push(
      `vars: ${Object.entries(item.vars)
        .slice(0, 15)
        .map(([k, v]) => `${k}: ${v}`)
        .join(', ')}`,
    );
  for (const [name, p] of Object.entries(item.pseudo ?? {})) {
    parts.push(p.drawn ? `${name} ${p.content} ${p.width}x${p.height}` : `${name} not drawn`);
  }
  if (item.html) parts.push(`html: ${cut(item.html, 300)}`);
  return parts.join(' | ');
}

/** { name: line } per target, or { name: [count line, ...lines] } when it asked for every match. */
export function partLines(targets) {
  const out = {};
  for (const t of targets) {
    const lines = t.items.map(partLine);
    if (!t.found) out[t.name] = 'matched nothing';
    else
      out[t.name] =
        lines.length === 1 && t.found === 1
          ? lines[0]
          : [`${t.found} match(es), ${t.visible} visible`, ...lines];
  }
  return out;
}
