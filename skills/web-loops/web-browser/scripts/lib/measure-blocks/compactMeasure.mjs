// A measure cut down to what was asked, so a reader never has to parse it: one small object per
// part with its box, each asked style, and each asked rule's winner.

// React's per-render ids (`__r_8_`) in a tag id or a scope key differ between two draws of one page.
const withoutRenderIds = (text) =>
  typeof text === 'string' ? text.replace(/__r_[0-9a-z]+_/gu, '') : text;

/** The winner of one key's rules: its value, where it comes from, and how many rules lost. */
function winnerOf(explained) {
  const [first, ...rest] = explained.rules;
  if (!first) return { computed: explained.computed, note: explained.note };
  return {
    ...(first.wins && first.value === explained.computed ? {} : { computed: explained.computed }),
    value: first.value,
    from: withoutRenderIds(first.sheet),
    selector: withoutRenderIds(first.selector),
    ...(first.important ? { important: true } : {}),
    ...(first.layer ? { layer: first.layer } : {}),
    ...(first.media ? { media: first.media } : {}),
    wins: first.wins,
    ...(rest.length || explained.more ? { others: rest.length + (explained.more ?? 0) } : {}),
  };
}

function compactItem(item) {
  const { part, visible, box, styles, rules, at, centre, toEdges, ...asked } = item;
  return {
    part,
    ...(visible ? {} : { visible: false }),
    box,
    ...(styles && Object.keys(styles).length ? { styles } : {}),
    ...(rules
      ? {
          rules: Object.fromEntries(
            Object.entries(rules).map(([key, each]) => [key, winnerOf(each)]),
          ),
        }
      : {}),
    ...asked,
  };
}

/** Each target as { name, found, ...its first (or every asked) item, compact }. */
export function compactTargets(targets) {
  return targets.map((target) => {
    const head = { name: target.name, found: target.found };
    if (!target.items.length) return head;
    if (target.items.length === 1) return { ...head, ...compactItem(target.items[0]) };
    return { ...head, items: target.items.map(compactItem) };
  });
}

/** One line per value that differs: `card styles.padding-top: 24px -> 40px`. */
export function changedLines(before, after) {
  const out = [];
  const walk = (a, b, at, name) => {
    if (a && b && typeof a === 'object' && typeof b === 'object') {
      for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
        walk(a[key], b[key], at ? `${at}.${key}` : key, name);
      }
      return;
    }
    if (JSON.stringify(a) !== JSON.stringify(b)) {
      out.push(`${name} ${at}: ${JSON.stringify(a ?? null)} -> ${JSON.stringify(b ?? null)}`);
    }
  };
  for (const target of after) {
    const was = before.find((each) => each.name === target.name);
    if (was) walk(was, target, '', target.name);
  }
  return out;
}

/**
 * A plain sentence for each part that does not fit the window, and for a page drawn wider than the
 * window, which is what an app with no layout for that width does.
 */
export function widthNotes(measure) {
  const notes = [];
  const width = measure.viewport.w;
  if (measure.app.w > width + 1) {
    notes.push(
      `the page is drawn ${measure.app.w} px wide in a ${width} px window: this app has no layout for that width, so the numbers are the wider layout's`,
    );
  }
  for (const target of measure.targets) {
    for (const item of target.items) {
      const right = item.box.x + item.box.w;
      if (item.visible && right > width + 1) {
        notes.push(
          `${target.name} is ${item.box.w} px wide and reaches ${Math.round(right)} px, past the ${width} px window`,
        );
      }
    }
  }
  return notes.slice(0, 6);
}
