// The live preview queue: which builder or preview page the Claude desktop
// browser pane should show next, read from the writes the UnifyApps Headless hook sees.
// Pure: the hook (`scripts/hooks.mjs`) turns one PostToolUse event into rows
// with `previewRowsFor`, and `preview pending` (`scripts/cmd/preview.mjs`)
// collapses the unread rows to one per tab with `pendingRows`. The file work
// is in `scripts/folder/preview-queue.mjs`.
import { extractEntityChanges } from './mcp-entity-changes.mjs';
import { entityUrl, previewUrl } from './entity-links.mjs';

/** The pane tabs, in the order `preview pending` returns them: the last row
 * wins when the pane can show only one page, so the app comes last. */
export const PREVIEW_TABS = Object.freeze(['objects', 'automations', 'app']);

/** The write tools whose success puts a row in the queue, as the hook matcher
 * in `hooks/hooks.json` names them. Reads and every other write run no hook,
 * so a build pays the hook only on the writes it would show. */
export const PREVIEW_WRITE_TOOLS = Object.freeze([
  'mcp__plugin_ua_object__apply_object_batch',
  'mcp__plugin_ua_automation-code__compile_and_save_workflow',
  'mcp__plugin_ua_automation-code__deploy_workflow',
  'mcp__plugin_ua_application-builder__create_app',
  'mcp__plugin_ua_application-builder__create_pages',
  'mcp__plugin_ua_application-builder__apply_page_edits',
  'mcp__plugin_ua_application-builder__update_pages',
]);

const TOOL_NAME = /^mcp__plugin_ua_([a-z0-9-]+)__([a-z0-9_]+)$/u;
const object = (value) => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const text = (value) => typeof value === 'string' && value.trim() ? value.trim().slice(0, 120) : null;

/** The hook's `tool_response` as the MCP result `extractEntityChanges` reads:
 * Claude Code passes an MCP tool's output through as it came, which is the
 * content blocks, with or without the `{content, isError}` envelope. */
function resultOf(response) {
  if (typeof response === 'string') return { content: [{ type: 'text', text: response }] };
  if (Array.isArray(response)) return { content: response };
  const envelope = object(response);
  if (Array.isArray(envelope.content) || (envelope.structuredContent && typeof envelope.structuredContent === 'object')) {
    return { content: Array.isArray(envelope.content) ? envelope.content : [], ...(envelope.structuredContent ? { structuredContent: envelope.structuredContent } : {}), isError: envelope.isError === true };
  }
  return Object.keys(envelope).length ? { content: [{ type: 'text', text: JSON.stringify(envelope) }] } : null;
}

function rowFor(tool, change, args, host) {
  const { entityClass, entityId, operation } = change;
  const name = text(change.entityName) ?? entityId;
  if (entityClass === 'object' && (operation === 'create' || operation === 'update')) {
    return { tab: 'objects', url: entityUrl(host, { kind: 'object', id: entityId }), label: `object ${name}` };
  }
  if (entityClass === 'automation' && ['create', 'update', 'deploy'].includes(operation)) {
    return { tab: 'automations', url: entityUrl(host, { kind: 'automation', id: entityId }), label: `automation ${name}${operation === 'deploy' ? ' (deployed)' : ''}` };
  }
  if (entityClass === 'page' && (operation === 'create' || operation === 'update')) {
    const appId = change.parentEntityId ?? args.toInterfaceId ?? args.interfaceId;
    return { tab: 'app', url: previewUrl(host, { kind: 'page', id: entityId, appId }), label: `page ${name}` };
  }
  if (entityClass === 'app' && operation === 'create' && tool === 'create_app') {
    return { tab: 'app', url: previewUrl(host, { kind: 'app', id: entityId }), label: `app ${name}` };
  }
  return null;
}

/**
 * The queue rows one successful write puts in the pane: `{tab, url, label, ts}`
 * per object created or changed, automation saved or deployed, page created or
 * edited, and app created. A read, a refused or failed write, a dry run, a tool
 * of another server and a response it cannot read give no rows.
 */
export function previewRowsFor({ toolName, args, response, host, at = new Date().toISOString() } = {}) {
  const match = TOOL_NAME.exec(String(toolName ?? ''));
  if (!match || typeof host !== 'string' || !host) return [];
  const [, server, tool] = match;
  const result = resultOf(response);
  if (!result) return [];
  const input = object(args);
  const { changes } = extractEntityChanges({ server: `/mcp/${server}`, tool, args: input, replies: [{ id: 1, result }], requestId: 1 });
  const rows = [];
  for (const change of changes) {
    const row = rowFor(tool, change, input, host);
    if (row?.url) rows.push({ ...row, ts: at });
  }
  return rows;
}

const validRow = (row) => PREVIEW_TABS.includes(row?.tab) && typeof row.url === 'string' && /^https:\/\//u.test(row.url);

/** The unread rows collapsed to the latest URL per tab, in `PREVIEW_TABS` order. */
export function pendingRows(rows = []) {
  const latest = new Map();
  for (const row of rows) if (validRow(row)) latest.set(row.tab, row);
  return PREVIEW_TABS.filter((tab) => latest.has(tab)).map((tab) => {
    const row = latest.get(tab);
    return { tab, url: row.url, label: typeof row.label === 'string' ? row.label.slice(0, 160) : tab };
  });
}
