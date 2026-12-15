// Runs inside the page: each function is sent as its source text (measureSource.mjs), so it uses
// nothing from outside its own body.
// Every style rule the page holds.

/**
 * Every style rule of the page, flattened once: nested rules get their full selector, with the
 * parent as :is(parent) the way CSS nesting reads `&`. Answers { list, layers, unreadable }.
 */
export function flattenRules(ctx, H, lib) {
  const list = [];
  const layers = [];
  const unreadable = [];
  let order = 0;
  const sheetName = (sheet, index) => {
    const node = sheet.ownerNode;
    if (node && node.id) return `<style id="${node.id}">`;
    if (sheet.href) return H.pathOnly(sheet.href);
    return node ? `<${node.tagName.toLowerCase()}> ${index}` : `adopted ${index}`;
  };
  const join = (parent, own) =>
    parent === null
      ? own
      : lib
          .splitSelectorList(own)
          .map((part) =>
            part.includes('&') ? part.split('&').join(`:is(${parent})`) : `:is(${parent}) ${part}`,
          )
          .join(', ');
  const walk = (rules, sheet, parent, media, layer) => {
    for (const rule of rules) {
      const kind = rule.constructor.name;
      if (kind === 'CSSStyleRule') {
        const full = join(parent, rule.selectorText);
        list.push({ selector: full, style: rule.style, sheet, media, layer, order: order++ });
        if (rule.cssRules && rule.cssRules.length) walk(rule.cssRules, sheet, full, media, layer);
      } else if (kind === 'CSSNestedDeclarations') {
        if (parent !== null)
          list.push({ selector: parent, style: rule.style, sheet, media, layer, order: order++ });
      } else if (kind === 'CSSMediaRule') {
        const cond = rule.conditionText || rule.media.mediaText;
        if (ctx.win.matchMedia(cond).matches)
          walk(rule.cssRules, sheet, parent, media ? `${media} and ${cond}` : cond, layer);
      } else if (kind === 'CSSSupportsRule') {
        if (CSS.supports(rule.conditionText)) walk(rule.cssRules, sheet, parent, media, layer);
      } else if (kind === 'CSSLayerBlockRule') {
        const name = `${layer === null ? '' : `${layers[layer]}.`}${rule.name || `(anonymous ${order})`}`;
        if (!layers.includes(name)) layers.push(name);
        walk(rule.cssRules, sheet, parent, media, layers.indexOf(name));
      } else if (kind === 'CSSContainerRule') {
        walk(
          rule.cssRules,
          sheet,
          parent,
          media ? `${media}; @container ${rule.conditionText}` : `@container ${rule.conditionText}`,
          layer,
        );
      } else if (kind === 'CSSImportRule' && rule.styleSheet) {
        let inner;
        try {
          inner = rule.styleSheet.cssRules;
        } catch (error) {
          unreadable.push(sheet);
          continue;
        }
        walk(inner, sheet, parent, media, layer);
      } else if (kind === 'CSSLayerStatementRule') {
        for (const name of rule.nameList) if (!layers.includes(name)) layers.push(name);
      }
    }
  };
  const sheets = [...ctx.doc.styleSheets, ...(ctx.doc.adoptedStyleSheets || [])];
  sheets.forEach((sheet, index) => {
    let rules;
    try {
      rules = sheet.cssRules;
    } catch (error) {
      unreadable.push(sheetName(sheet, index));
      return;
    }
    walk(rules, sheetName(sheet, index), null, null, null);
  });
  return { list, layers, unreadable };
}
