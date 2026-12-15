// Runs inside the page: each function is sent as its source text (measureSource.mjs), so it uses
// nothing from outside its own body.
// The specificity of a selector. Also called in Node, where it is tested.

/** [ids, classes/attributes/pseudo-classes, types/pseudo-elements] of one complex selector. */
export function specificity(selector) {
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const max = (list) =>
    list.reduce(
      (best, each) =>
        each[0] > best[0] ||
        (each[0] === best[0] && (each[1] > best[1] || (each[1] === best[1] && each[2] > best[2])))
          ? each
          : best,
      [0, 0, 0],
    );
  const listOf = (text) => {
    const parts = [];
    let depth = 0;
    let from = 0;
    for (let at = 0; at < text.length; at++) {
      const ch = text[at];
      if (ch === '"' || ch === "'") {
        const q = ch;
        at++;
        while (at < text.length && text[at] !== q) {
          if (text[at] === '\\') at++;
          at++;
        }
        continue;
      }
      if (ch === '(' || ch === '[') depth++;
      else if (ch === ')' || ch === ']') depth--;
      else if (ch === ',' && depth === 0) {
        parts.push(text.slice(from, at));
        from = at + 1;
      }
    }
    parts.push(text.slice(from));
    return parts.map((p) => p.trim()).filter(Boolean);
  };
  const ELEMENT_PSEUDO = new Set(['before', 'after', 'first-line', 'first-letter']);
  let total = [0, 0, 0];
  const s = String(selector);
  let at = 0;
  // An identifier, with CSS escapes (`.md\:flex` is one class) and non-ASCII letters.
  const skipIdent = () => {
    while (at < s.length) {
      if (s[at] === '\\') {
        at += 2;
        continue;
      }
      if (/[\w-]/u.test(s[at]) || s.charCodeAt(at) > 127) {
        at++;
        continue;
      }
      break;
    }
  };
  while (at < s.length) {
    const ch = s[at];
    if (ch === '"' || ch === "'") {
      const q = ch;
      at++;
      while (at < s.length && s[at] !== q) {
        if (s[at] === '\\') at++;
        at++;
      }
      at++;
      continue;
    }
    if (ch === '#') {
      total = add(total, [1, 0, 0]);
      at++;
      skipIdent();
      continue;
    }
    if (ch === '.') {
      total = add(total, [0, 1, 0]);
      at++;
      skipIdent();
      continue;
    }
    if (ch === '[') {
      total = add(total, [0, 1, 0]);
      let depth = 0;
      for (; at < s.length; at++) {
        if (s[at] === '"' || s[at] === "'") {
          const q = s[at];
          at++;
          while (at < s.length && s[at] !== q) {
            if (s[at] === '\\') at++;
            at++;
          }
          continue;
        }
        if (s[at] === '[') depth++;
        else if (s[at] === ']') {
          depth--;
          if (depth === 0) {
            at++;
            break;
          }
        }
      }
      continue;
    }
    if (ch === ':') {
      const element = s[at + 1] === ':';
      at += element ? 2 : 1;
      const start = at;
      skipIdent();
      const name = s.slice(start, at).toLowerCase();
      let args = null;
      if (s[at] === '(') {
        let depth = 0;
        const open = at;
        for (; at < s.length; at++) {
          if (s[at] === '(') depth++;
          else if (s[at] === ')') {
            depth--;
            if (depth === 0) {
              at++;
              break;
            }
          }
        }
        args = s.slice(open + 1, at - 1);
      }
      if (element || ELEMENT_PSEUDO.has(name)) {
        total = add(total, [0, 0, 1]);
        continue;
      }
      if (name === 'where') continue;
      if (name === 'is' || name === 'not' || name === 'has' || name === 'matches') {
        total = add(total, max(listOf(args ?? '').map((each) => specificity(each))));
        continue;
      }
      if ((name === 'nth-child' || name === 'nth-last-child') && args && /\bof\b/u.test(args)) {
        total = add(
          add(total, [0, 1, 0]),
          max(listOf(args.slice(args.search(/\bof\b/u) + 2)).map((each) => specificity(each))),
        );
        continue;
      }
      total = add(total, [0, 1, 0]);
      continue;
    }
    if (/[a-zA-Z_-]/u.test(ch) && (at === 0 || /[\s>+~(,]/u.test(s[at - 1]))) {
      total = add(total, [0, 0, 1]);
      skipIdent();
      continue;
    }
    at++;
  }
  return total;
}
