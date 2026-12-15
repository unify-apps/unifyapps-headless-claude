import { UaError } from '../lib/contracts.mjs';
import { sessionHome } from '../folder/local.mjs';
import { previewQueuePath, takePendingPreviews } from '../folder/preview-queue.mjs';

const shellQuote = (value) => `'${String(value).replace(/'/gu, "'\\''")}'`;

// `preview pending`: the pages the Claude desktop browser pane should show
// now, from the writes the UnifyApps Headless hook recorded in this session's queue since
// the last call: the latest URL per tab (objects, automations, app), in that
// order, then the cursor moves past them. File work only: no tenant, no model.
export async function run(command, args = [], flags = {}, ctx = {}) {
  if (command !== 'pending') throw new UaError('USAGE', 'Use ua preview pending.');
  if (!ctx.state || !ctx.home) throw new UaError('NOT_STARTED');
  const home = sessionHome(ctx.home, ctx.sessionId);
  const rows = takePendingPreviews(home);
  const queueFile = previewQueuePath(home);
  const watch = `tail -n 0 -F ${shellQuote(queueFile)}`;
  const message = rows.length
    ? `${rows.length} to show: ${rows.map((row) => `${row.tab}: ${row.label}`).join('; ')}.`
    : 'Nothing new to show.';
  return { data: { rows, queueFile, watch }, message };
}
