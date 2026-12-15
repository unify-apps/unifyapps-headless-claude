// What the bridge does around a `push_code_patch` that never answered.
// The tenant's gateway gives up after about 29 seconds while the commit is still
// running, so the bridge passed on a bare `HTTP 502` and the builder sent the
// same change again, which then met `busy`: the first push had committed. So
// after a 5xx, or the bridge's own deadline, the bridge reads the pushed branch's
// head and answers what it read — a head past the commit the push was built on as
// `saved`, `PUSH_NOT_SAVED` (safe to send again) when it never moved, or
// `PUSH_OUTCOME_UNKNOWN` when it could not be told.
// The read is not one immediate read: a commit that is still running has not
// moved the head yet, and answering `PUSH_NOT_SAVED` then is the blind resend
// this exists to stop, merely said by the bridge. So it keeps reading until the
// head moves or the wait passes, and only a head still unmoved after that is
// `PUSH_NOT_SAVED`. The wait is as long as the bridge allows the push itself
// (`TOOL_TIMEOUT_MS.push_code_patch` in mcp-bridge.mjs, passed in as `waitMs`),
// because the engine builds the patch before it commits: a commit still running
// after the gateway's 29 s cut is the case this exists for, and a shorter wait
// would call it not-saved and let the builder resend it.
// The head is read with the tool that answers the branch that was pushed.
// `get_code_app` takes only `appId` and answers the app's own default branch, so a
// push of any other branch is read with `list_code_app_versions {appId, branch}`,
// which lists that branch's commits, newest first. Another branch's head is never
// used: it would report `saved` for a commit that never landed.
// Pure: the reads go through `send`.

// How long to keep reading for a head a still-running commit has not moved yet:
// the same budget the bridge allows `push_code_patch` itself, since the engine
// builds the patch and only then commits it.
export const PUSH_WAIT_MS = 360_000;
export const PUSH_READ_EVERY_MS = 5_000;

const defaultSleep = (ms) => new Promise((done) => setTimeout(done, ms));

const textOf = (reply) => (reply?.result?.content ?? []).map((part) => part?.text ?? '').join('');
function jsonOf(reply) {
  try { return JSON.parse(textOf(reply)); } catch { return null; }
}
const answer = (id, body, isError = false) => [{ jsonrpc: '2.0', id, result: {
  content: [{ type: 'text', text: typeof body === 'string' ? body : JSON.stringify(body, null, 2) }], ...(isError ? { isError: true } : {}) } }];

/**
 * Whether a failed call leaves the write's fate unknown: a 5xx from the gateway,
 * or the bridge's own deadline (`noAnswer` in mcp-bridge.mjs). Everything else —
 * a refused sign-in, a 4xx — answered itself and is handed back unchanged.
 */
export function mayHaveWritten(error) {
  return error?.code === 'PLATFORM_UNREACHABLE'
    && (Number(error?.details?.status) >= 500 || Number.isFinite(error?.details?.timeoutSeconds));
}

const APP = 'get_code_app';
const VERSIONS = 'list_code_app_versions';

const named = (value) => typeof value === 'string' && value !== '';
const topLevelHead = (read) => {
  if (named(read?.head)) return read.head;
  if (named(read?.head?.sha)) return read.head.sha;
  if (named(read?.headSha)) return read.headSha;
  if (named(read?.sha)) return read.sha;
  return null;
};

/**
 * The head of `branch` in a `get_code_app` answer, or null when the answer is not
 * about that branch. `get_code_app` takes only `appId`, so it answers the app's own
 * default branch: only an answer that names the pushed branch is read as that
 * branch's head, and one that names another branch — or none — is never read as this
 * push's, which would report `saved` for a commit that never landed.
 */
function defaultBranchHead(read, branch) {
  const answered = named(read?.defaultBranch) ? read.defaultBranch : named(read?.branch) ? read.branch : null;
  if (!named(branch)) return topLevelHead(read);
  return answered === branch ? topLevelHead(read) : null;
}

/** The commit a `saved` entry of a `list_code_app_versions` answer names, or null. */
const entryHead = (entry) => (named(entry?.sha) ? entry.sha : named(entry?.commit) ? entry.commit
  : named(entry?.head?.sha) ? entry.head.sha : named(entry?.head) ? entry.head : null);

/** The pushed branch's head from `list_code_app_versions`, the read that takes a branch. */
async function readBranchVersions({ send, msg, appId, branch }) {
  let read;
  try {
    const replies = await send({ jsonrpc: '2.0', id: `${msg.id}-push-versions`, method: 'tools/call',
      params: { name: VERSIONS, arguments: { appId, branch, limit: 1 } } });
    read = jsonOf(replies.find((reply) => reply?.result));
  } catch (error) {
    return { problem: `the ${branch} that was pushed could not be read: ${error?.message ?? error}` };
  }
  if (!read || read.ok === false) return { problem: `its answer for ${branch} said it could not be read` };
  // `saved` is that branch's commits, newest first.
  const sha = entryHead((read.saved ?? []).find((entry) => entryHead(entry)));
  return sha ? { sha, readBack: VERSIONS, branchOnly: true } : { problem: `its answer named no commit on ${branch}` };
}

/** One `get_code_app` read: the head of the branch the app works on, or why it is not the pushed branch. */
async function readApp({ send, msg, appId, branch }) {
  let read;
  try {
    const replies = await send({ jsonrpc: '2.0', id: `${msg.id}-push-read`, method: 'tools/call',
      params: { name: APP, arguments: { appId } } });
    read = jsonOf(replies.find((reply) => reply?.result));
  } catch (error) {
    return { problem: `it could not be read: ${error?.message ?? error}` };
  }
  if (!read || read.ok === false) return { problem: 'its answer said it could not be read' };
  const sha = defaultBranchHead(read, branch);
  if (sha) return { sha, readBack: APP };
  const answered = named(read?.defaultBranch) ? read.defaultBranch : named(read?.branch) ? read.branch : null;
  // `get_code_app` answers the app's own default branch. An answer that is not the
  // branch that was pushed — another branch, or none — cannot judge it, so the
  // pushed branch is read with the tool that takes one.
  if (named(branch) && answered !== branch) {
    return { problem: answered ? `it answers the ${answered} branch, not the ${branch} that was pushed` : `it names no ${branch} to read`, tryBranch: true };
  }
  return { problem: 'its answer named no branch head' };
}

/**
 * One read of the pushed branch's head, or the reason it could not be told.
 * `get_code_app` is asked first, and answers the app's own default branch; a push
 * of any other branch is read with `list_code_app_versions`, the read that takes
 * the branch that was pushed. `versionsOnly` skips the app read once it has
 * answered another branch, so a non-default branch costs one call per poll.
 */
async function readHead({ send, msg, appId, branch, versionsOnly = false }) {
  let appProblem = null;
  if (!versionsOnly) {
    const app = await readApp({ send, msg, appId, branch });
    if (app.sha) return app;
    if (!app.tryBranch) return { problem: app.problem };
    appProblem = app.problem;
  }
  const versions = await readBranchVersions({ send, msg, appId, branch });
  return versions.problem && appProblem ? { problem: `${versions.problem} (the app read ${appProblem})` } : versions;
}

/**
 * Reads the branch head until it moves past `base` or `waitMs` passes. A commit
 * that is still running leaves the head where it was, so one immediate read is
 * not an answer; only a head still unmoved after the wait is.
 */
async function waitForHeadMoved({ send, msg, appId, branch, base, waitMs, everyMs, now, sleep }) {
  const until = now() + waitMs;
  let versionsOnly = false;
  for (;;) {
    const read = await readHead({ send, msg, appId, branch, versionsOnly });
    versionsOnly = versionsOnly || read.branchOnly === true;
    if (read.problem || read.sha !== base) return read;
    if (now() + everyMs > until) return read;
    await sleep(everyMs);
  }
}

/**
 * Sends a real `push_code_patch` and, when it does not answer, reads the pushed
 * branch's head until it moves and answers what it read. `base` is the commit the
 * push was built on: the head the branch must have moved past for the push to have
 * landed. `waitMs` is how long a push may take (the bridge passes the same budget
 * it allows `push_code_patch`), so a commit still running is never called
 * not-saved.
 */
export async function pushAndConfirm({ msg, send, base, now = Date.now, sleep = defaultSleep,
  waitMs = PUSH_WAIT_MS, everyMs = PUSH_READ_EVERY_MS }) {
  try {
    return await send(msg);
  } catch (error) {
    if (!mayHaveWritten(error)) throw error;
    const args = msg.params?.arguments ?? {};
    const appId = args.appId;
    if (typeof appId !== 'string' || !appId) throw error;
    const branch = args.branch;
    const started = now();
    const read = typeof base === 'string' && base
      ? await waitForHeadMoved({ send, msg, appId, branch, base, waitMs, everyMs, now, sleep })
      : await readHead({ send, msg, appId, branch });
    if (read.problem) {
      return answer(msg.id, `PUSH_OUTCOME_UNKNOWN: push_code_patch did not answer (${error.message}) and ${read.problem}. `
        + 'Do not send the same push blind: read the app with `get_code_app` and pull with `get_branch_codebase` first.', true);
    }
    if (typeof base !== 'string' || !base) {
      return answer(msg.id, `PUSH_OUTCOME_UNKNOWN: push_code_patch did not answer (${error.message}) and the branch head is ${read.sha}, `
        + 'but the push named no commit to compare it with, so whether yours landed cannot be told. '
        + 'Do not send the same push blind: pull with `get_branch_codebase` first.', true);
    }
    if (read.sha !== base) {
      // The head moved past the commit the push was built on, so a commit landed —
      // though a moved head alone does not say it was this push's: several people
      // commit to an app one after another. No `commit`, so the checkout's base is
      // not moved from a read: a pull is what reconciles it, and it leaves nothing
      // to send when the commit is already here.
      return answer(msg.id, { ok: true, sent: true, saved: true, head: read.sha, base, readBack: read.readBack,
        note: `The push did not answer, so the bridge read the branch back with \`${read.readBack}\`: the head is now ${read.sha}, past the ${base} the push was built on, so a commit landed. `
          + 'A moved head is not proof it was this push, because several people commit to an app one after another. '
          + 'Pull with `get_branch_codebase`: when your change is already in what comes, it is committed and there is nothing left to push; when it is not, push once more.' });
    }
    const seconds = Math.round((now() - started) / 1000);
    return answer(msg.id, `PUSH_NOT_SAVED: push_code_patch did not answer (${error.message}) and the branch head is still ${read.sha} ${seconds} seconds later, `
      + 'as long as a push is allowed to take, so nothing was committed. Your change is still in the checkout, and sending the same push again is safe.', true);
  }
}
