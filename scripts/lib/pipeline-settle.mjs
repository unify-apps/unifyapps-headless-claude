// What the bridge does after a Data Pipeline deploy, restart or pause. The tool
// answers as soon as the platform accepts the change, but the change takes 1 to
// 4 minutes to settle (a UAT deploy: 3 min 15 s to 3 min 44 s; a pause: under a
// minute). A builder agent cannot wait — Claude Code blocks a foreground
// `sleep` — so in one live run it read the pipeline about 100 times back to back,
// and in the next made about 100 clock checks between 9 reads. So the bridge
// reads the pipeline itself, every 30 seconds, until it is no longer transient,
// and answers the settled state with the tool's own answer. Pure: reads go
// through `send`.

export const SETTLE_TOOLS = new Set(['deploy_data_pipeline', 'redeploy_data_pipeline', 'undeploy_data_pipeline']);
export const SETTLE_WAIT_MS = 6 * 60_000;
export const SETTLE_READ_EVERY_MS = 30_000;

const textOf = (reply) => (reply?.result?.content ?? []).map((part) => part?.text ?? '').join('');

/** One read: the pipeline's deployment, or null when the read fails. */
async function readDeployment(send, msg, pipelineId) {
  try {
    const replies = await send({ jsonrpc: '2.0', id: `${msg.id}-settle-read`, method: 'tools/call',
      params: { name: 'get_data_pipeline', arguments: { pipelineId } } });
    const reply = replies.find((candidate) => candidate?.result);
    if (!reply || reply.result.isError) return null;
    const deployment = JSON.parse(textOf(reply))?.deployment;
    return deployment && typeof deployment.isTransient === 'boolean' ? deployment : null;
  } catch { return null; }
}

const settledView = (deployment) => ({
  isRunning: deployment.isRunning, isTransient: deployment.isTransient, isResumable: deployment.isResumable,
  status: deployment.state?.status, statusDescription: deployment.state?.statusDescription,
  deployedPipelineId: deployment.state?.deployedPipelineId,
});

/**
 * Sends a deploy, restart or pause and, once the platform accepts it, reads the
 * pipeline until it settles or `waitMs` passes. The tool's answer is kept as it
 * is; one more text part carries `settle`.
 */
export async function sendAndSettle({ msg, send, now = Date.now, sleep = (ms) => new Promise((done) => setTimeout(done, ms)),
  waitMs = SETTLE_WAIT_MS, everyMs = SETTLE_READ_EVERY_MS }) {
  const pipelineId = msg.params?.arguments?.pipelineId;
  const replies = await send(msg);
  const own = replies.find((reply) => reply?.id === msg.id);
  if (typeof pipelineId !== 'string' || !own?.result || own.result.isError) return replies;
  const started = now();
  let last = null;
  for (;;) {
    if (now() + everyMs - started > waitMs) break;
    await sleep(everyMs);
    last = (await readDeployment(send, msg, pipelineId)) ?? last;
    if (last && !last.isTransient) break;
  }
  const afterSeconds = Math.round((now() - started) / 1000);
  const settle = last && !last.isTransient
    ? { settled: true, afterSeconds, ...settledView(last) }
    : { settled: false, afterSeconds, ...(last ? settledView(last) : {}),
      note: `Still settling after ${afterSeconds} seconds (UnifyApps Headless read the pipeline every ${everyMs / 1000} s). `
        + 'Do not send the change again: read get_data_pipeline later, or report the live state as still settling.' };
  return replies.map((reply) => (reply === own
    ? { ...reply, result: { ...reply.result, content: [...(reply.result.content ?? []), { type: 'text', text: JSON.stringify({ settle }, null, 2) }] } }
    : reply));
}
