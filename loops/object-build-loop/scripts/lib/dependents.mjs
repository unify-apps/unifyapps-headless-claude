// Find what uses an object: every automation and page that reads or writes it, inside and outside the
// solution, merged from the solution's own wiring (ua impact), a name and tag search of the tenant's
// automations, and each app's data sources. No tool says what uses an object across the whole tenant, so
// what the search cannot reach is always written down, never read as "nothing uses it". Pure.

// Storage operations that change rows. Everything else that names the object reads it; a trigger
// (storage_by_unifyapps_on_…) runs when the rows change, which counts as reading them.
const WRITES = /_(create|update|upsert|delete|archive|clone|import|share|insert_entity_part)/u;

/** Pure: reads or writes, from a storage operation's name. */
export const modeOf = (resource) => {
  const name = String(resource ?? '');
  // A trigger's name holds the change it waits for (on_create_record), not a write of its own.
  if (/^storage_by_unifyapps_on_/u.test(name)) return 'reads';
  return WRITES.test(name) ? 'writes' : 'reads';
};

/** Pure: the storage operation a page data source runs, from get_data_sources' reply, which keeps it under `properties`. */
export const resourceOf = (source) => source?.properties?.context?.resourceName ?? null;

// How far back from a mention of the object the operation that names it may sit, in characters: an op(…)
// call's options come right after its name, so 1,500 covers a long options object and not the call before.
const OP_WINDOW = 1500;

/**
 * Pure: the storage operations in an automation's code that name the object, each { resource, mode }.
 * The code calls op("storage_by_unifyapps", "<operation>", { object_type: "<object id>", … }).
 */
export function usesInCode(code, objectId) {
  const text = String(code ?? '');
  const found = [];
  let at = text.indexOf(objectId);
  while (at >= 0) {
    const before = text.slice(Math.max(0, at - OP_WINDOW), at);
    const ops = [...before.matchAll(/"(storage_by_unifyapps_[a-z_]+)"/gu)];
    const resource = ops.at(-1)?.[1] ?? null;
    found.push({ resource, mode: resource ? modeOf(resource) : 'reads' });
    at = text.indexOf(objectId, at + objectId.length);
  }
  return found;
}

/** Pure: the words of an object's name worth searching automation names for. */
export function searchWords(name) {
  // Generic words and run prefixes match too many automations to tell anything.
  const common = new Set(['object', 'objects', 'record', 'records', 'data', 'table', 'list', 'test', 'zz', 'loop']);
  return [...new Set(String(name ?? '').split(/[^A-Za-z0-9]+/u).map((word) => word.toLowerCase())
    .filter((word) => word.length >= 4 && !common.has(word) && !/^\d+$/u.test(word)))];
}

const key = (user) => `${user.kind}:${user.id}`;

/**
 * Pure: one row per automation or page from every source, its reads and writes joined.
 * `impactRows` are ua impact's rows; `automations` the opened automations outside the cache
 * ({ id, name, uses, deployed }); `pages` the data-source matches ({ appId, appName, pageId, pageName, dataSourceId, resource });
 * `inSolution` the ids the solution holds.
 */
export function mergeUsers({ objectId, impactRows = [], automations = [], pages = [], codeApps = [], inSolution = new Set() }) {
  const users = new Map();
  const add = (user, mode, part) => {
    const existing = users.get(key(user)) ?? { ...user, object: objectId, reads: false, writes: false, parts: [] };
    existing[mode] = true;
    if (part && !existing.parts.includes(part)) existing.parts.push(part);
    users.set(key(existing), existing);
  };
  for (const row of impactRows) {
    if (row.certainty !== 'found' || !['page', 'automation'].includes(row.entity?.kind)) continue;
    const kind = row.entity.kind;
    add({ kind, id: row.entity.id, name: row.entity.name ?? null, inSolution: true, owner: row.owner ?? (kind === 'page' ? 'app-agent' : 'automation-agent') },
      /\bwrite\b/u.test(row.why ?? '') ? 'writes' : 'reads', row.part ?? null);
  }
  for (const automation of automations) {
    for (const use of automation.uses) {
      add({ kind: 'automation', id: automation.id, name: automation.name, inSolution: inSolution.has(automation.id), solution: automation.solution ?? null, owner: 'automation-agent', deployed: automation.deployed ?? null },
        use.mode, use.resource);
    }
  }
  for (const page of pages) {
    add({ kind: 'page', id: page.pageId, name: page.pageName ?? null, app: page.appName ?? page.appId, inSolution: page.inSolution ?? true, solution: page.solution ?? null, owner: 'app-agent' },
      modeOf(page.resource), `data source ${page.dataSourceId}${page.resource ? ` (${page.resource})` : ''}`);
  }
  // A code app reads the object through its own source; whether it also writes is in the lines named, so it counts as both.
  for (const app of codeApps) {
    for (const line of app.lines) {
      add({ kind: 'code-app', id: app.id, name: app.name ?? app.id, inSolution: app.inSolution ?? true, solution: app.solution ?? null, owner: 'code-app-agent' }, 'reads', line);
      add({ kind: 'code-app', id: app.id }, 'writes', null);
    }
  }
  return [...users.values()];
}

/** Pure: what the search could not reach. Never empty: no tool lists everything that uses an object. */
export function notCheckedLines({ objectName, words, tags, skipped = [], cap = 0, failures = [], unknownRows = [], otherSolutions = [] }) {
  const missed = [`whose name holds none of ${words.length ? `the words ${words.join(', ')} (from "${objectName}")` : `"${objectName}"`}`, tags.length ? `and that carry none of the tags ${tags.join(', ')}` : null].filter(Boolean).join(' ');
  return [
    `automations elsewhere on the tenant ${missed}`,
    otherSolutions.length ? `apps outside this solution and ${otherSolutions.join(', ')}` : 'apps outside this solution',
    ...unknownRows.map((row) => `${row.entity?.kind} ${row.entity?.name ?? row.entity?.id}: ${row.why}`),
    ...(skipped.length ? [`${skipped.length} more automations the search found, not opened past the first ${cap} (${skipped.slice(0, 5).join(', ')}${skipped.length > 5 ? ', …' : ''})`] : []),
    ...failures.map((failure) => `${failure.what}: the read failed (${failure.error})`),
  ];
}

/** Pure: dependents.md for people: one table row per user, then what was not checked. */
export function dependentsMarkdown({ objects, users, notChecked, after = false }) {
  const lines = [`# ${after ? 'Still uses the old object' : 'What uses it'}`, '', `Objects: ${objects.map((object) => `${object.name ?? object.id} (${object.id})`).join(', ')}`, ''];
  if (users.length) {
    lines.push('| Object | Kind | Name | Reads | Writes | In this solution | Deployed | Owner | Where |', '|---|---|---|---|---|---|---|---|---|');
    for (const user of users) {
      lines.push(`| ${user.object} | ${user.kind} | ${user.name ?? user.id}${user.app ? ` (${user.app})` : ''} | ${user.reads ? 'yes' : ''} | ${user.writes ? 'yes' : ''} | ${user.inSolution ? 'yes' : `no${user.solution ? `: ${user.solution}` : ''}`} | ${user.deployed ?? ''} | ${user.owner} | ${user.parts.join('; ')} |`);
    }
  } else {
    lines.push('The search found no automation or page that reads or writes these objects.');
  }
  lines.push('', 'Not checked:', ...notChecked.map((line) => `- ${line}`), '');
  return lines.join('\n');
}
