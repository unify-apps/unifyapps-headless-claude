// What the bridge does around a `publish_app` that does not say it landed.
// A deploy of a big app can still be running when the tool stops waiting: the
// tool then answers `outcomeUnknown`, or the bridge's own deadline runs out
// first. In one test, 3 of 4 such publishes were sent again at
// once. One landed 67 s after it was sent; another app went live 118 s after
// the first send, 52 s after the resend, and the record cannot say which. So
// the bridge reads the app itself, with `publish_app {dryRun: true}`, until the
// version it published is live, and answers what it read. A publish it could not
// confirm is remembered, and the next real publish of that app waits for it
// first, so a resend is never sent blind. Pure: the reads go through `send`.

// How long to keep reading after an unknown answer: past the 118 s above for an
// answer that came at about 61 s.
export const PUBLISH_WAIT_MS = 90_000;
export const PUBLISH_READ_EVERY_MS = 5_000;
// After this, a publish the bridge could not confirm is taken as not landing.
export const PENDING_PUBLISH_MS = 10 * 60_000;

const textOf = (reply) => (reply?.result?.content ?? []).map((part) => part?.text ?? '').join('');
function jsonOf(reply) {
  try { return JSON.parse(textOf(reply)); } catch { return null; }
}
const answer = (id, body, isError = false) => [{ jsonrpc: '2.0', id, result: {
  content: [{ type: 'text', text: typeof body === 'string' ? body : JSON.stringify(body, null, 2) }], ...(isError ? { isError: true } : {}) } }];
// The bridge's own deadline (`noAnswer` in mcp-bridge.mjs).
const isNoAnswer = (error) => error?.code === 'PLATFORM_UNREACHABLE' && Number.isFinite(error?.details?.timeoutSeconds);

/** One dry-run read: the app's saved version and its live deployment, or null when the read fails. */
async function readApp(send, msg, appId) {
  try {
    const replies = await send({ jsonrpc: '2.0', id: `${msg.id}-publish-read`, method: 'tools/call',
      params: { name: 'publish_app', arguments: { host: msg.params.arguments.host, appId, dryRun: true } } });
    const read = jsonOf(replies.find((reply) => reply?.result));
    return Number.isInteger(read?.entityVersion) ? read : null;
  } catch { return null; }
}

/** Reads until `version` is live or `waitMs` passes. Answers the last read, and whether it showed the version live. */
export async function waitUntilLive({ send, msg, appId, version, waitMs = PUBLISH_WAIT_MS, everyMs = PUBLISH_READ_EVERY_MS, now = Date.now, sleep }) {
  const until = now() + waitMs;
  let read = null;
  for (;;) {
    read = (await readApp(send, msg, appId)) ?? read;
    const live = read?.deploymentState?.entityVersion;
    if (Number.isInteger(live) && Number.isInteger(version) && live >= version) return { live: true, read };
    if (now() + everyMs > until) return { live: false, read };
    await sleep(everyMs);
  }
}

function landedAnswer(id, appId, version, read, seconds) {
  const state = read.deploymentState ?? {};
  return answer(id, { published: true, appId, entityVersion: version,
    ...(Number.isInteger(state.version) ? { deploymentVersion: state.version } : {}), deploymentState: state,
    landedAfterSeconds: seconds,
    note: `The deploy did not answer in time, so UnifyApps Headless read the app until version ${version} was live. This reply has no liveUrl or pageUrls.` });
}

function notConfirmedText(appId, version, read, seconds) {
  const live = read?.deploymentState?.entityVersion;
  return `PUBLISH_NOT_CONFIRMED: publish_app sent the deploy of '${appId}' version ${version}, and ${seconds} seconds later `
    + (Number.isInteger(live) ? `the live version is still ${live}. ` : 'the app could not be read. ')
    + 'The deploy may still be running. Do not publish again on a guess. When you are ready, send the same publish_app call once more: '
    + 'it first waits for this deploy, and sends nothing when the version you name is already live.';
}

/**
 * Sends a real `publish_app` and answers whether it landed. `pending` is the
 * bridge's Map of appId -> {version, at} for publishes it could not confirm.
 */
export async function publishAndConfirm({ msg, send, pending, now = Date.now, sleep = (ms) => new Promise((done) => setTimeout(done, ms)), waitMs = PUBLISH_WAIT_MS }) {
  const args = msg.params?.arguments ?? {};
  const appId = args.appId;
  if (args.dryRun === true || typeof appId !== 'string' || !appId) return send(msg);
  const started = now();
  const earlier = pending.get(appId);
  if (earlier && started - earlier.at < PENDING_PUBLISH_MS) {
    const { live, read } = await waitUntilLive({ send, msg, appId, version: earlier.version, waitMs, now, sleep });
    pending.delete(appId);
    const liveVersion = read?.deploymentState?.entityVersion;
    // The version this call names is live already: the tool would send nothing either.
    if (live && Number.isInteger(args.expectedVersion) && liveVersion >= args.expectedVersion) {
      return answer(msg.id, { published: false, alreadyLive: true, appId, entityVersion: liveVersion, deploymentState: read.deploymentState,
        note: `The earlier publish of version ${earlier.version} landed, so nothing was sent.` });
    }
  } else if (earlier) pending.delete(appId);

  let replies, unknown = false;
  try {
    replies = await send(msg);
    unknown = jsonOf(replies.find((reply) => reply?.id === msg.id))?.outcomeUnknown === true;
  } catch (error) {
    if (!isNoAnswer(error)) throw error;
    unknown = true;
  }
  if (!unknown) return replies;
  const version = Number.isInteger(args.expectedVersion) ? args.expectedVersion
    : jsonOf(replies?.find((reply) => reply?.id === msg.id))?.entityVersion ?? (await readApp(send, msg, appId))?.entityVersion;
  const { live, read } = await waitUntilLive({ send, msg, appId, version, waitMs, now, sleep });
  const seconds = Math.round((now() - started) / 1000);
  if (live) return landedAnswer(msg.id, appId, version, read, seconds);
  if (Number.isInteger(version)) pending.set(appId, { version, at: started });
  return answer(msg.id, notConfirmedText(appId, version, read, seconds), true);
}
