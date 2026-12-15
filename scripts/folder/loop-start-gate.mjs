// The loops' start check, enforced. A loop's own text cannot be relied on to run a
// step (real runs skipped them), so the guard hook refuses a loop's first builder,
// browser or device step until the start check passed for that loop in this session.
// The hook only reads files: the session transcript and the record the start check
// writes here. It never calls the tenant.
import fs from 'node:fs';
import path from 'node:path';
import { UA_HOME, atomicFile, sessionIdPattern } from '../lib/session-paths.mjs';

const folder = () => path.join(UA_HOME, 'session', 'start-check');
const recordFile = (sessionId) => path.join(folder(), `${sessionId}.json`);
const START_CHECK = 'node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/loop-preflight/scripts/start-check.mjs"';
// A person typing /ua:<x>-loop, or Claude loading it with the Skill tool.
const LOOP_LOAD = /<command-name>\/ua:([a-z0-9-]+-loop)<\/command-name>|"name":"Skill","input":\{"skill":"\/?ua:([a-z0-9-]+-loop)"/u;
// The scripts that drive a browser or a device for a loop. The loops call the device pool through device-pool.mjs.
const BROWSER_OR_DEVICE = /(?:app-verify\/scripts\/browser|app-test-discover-loop\/scripts\/walk|web-browser\/scripts\/measure-blocks)\.mjs|native-device-pool\/scripts\/device-pool\.(?:mjs|sh)|loop-kit\/device\/pool\/device-pool\.(?:mjs|sh)/u;
// Installing the browser opens no page and reaches no tenant, so an install alone is never held. Every other browser call in the same command still is.
const BROWSER_INSTALL = /app-verify\/scripts\/browser\.mjs["']?\s+--install(?=[\s;&|]|$)/gu;

/** Called by start-check.mjs: the latest answer for one loop in this session. */
export function recordStartCheck(sessionId, { loop, status, line, checkedAt }) {
  if (!sessionIdPattern.test(sessionId ?? '') || !loop) return;
  const records = readStartChecks(sessionId);
  records[loop] = { status, line, checkedAt };
  fs.mkdirSync(folder(), { recursive: true, mode: 0o700 });
  atomicFile(recordFile(sessionId), JSON.stringify(records, null, 2) + '\n');
}

export function readStartChecks(sessionId) {
  try { return JSON.parse(fs.readFileSync(recordFile(sessionId), 'utf8')) ?? {}; } catch { return {}; }
}

/** The loop this session loaded last, and when, from its transcript. Null when no loop was loaded. */
export function lastLoopLoaded(transcriptPath, { tailBytes = TAIL_BYTES } = {}) {
  let lines;
  try { lines = readTail(transcriptPath, tailBytes).split('\n'); } catch { return null; }
  for (let index = lines.length - 1; index >= 0; index--) {
    if (!LOOP_LOAD.test(lines[index])) continue; // cheap text match first; most lines name no loop
    let entry;
    try { entry = JSON.parse(lines[index]); } catch { continue; }
    const loop = loopLoadedBy(entry);
    if (loop) return { loop, at: entry.timestamp ?? null };
  }
  return null;
}

// A loop's first step comes soon after it loads, so its load is near the end of the transcript; reading
// only the tail keeps the hook fast on the 300 MB transcripts long sessions reach. An older load is missed,
// and a missed load lets the call through, never holds it.
const TAIL_BYTES = 32 * 1024 * 1024;

function readTail(file, bytes) {
  const size = fs.statSync(file).size;
  const length = Math.min(size, bytes);
  const buffer = Buffer.alloc(length);
  const handle = fs.openSync(file, 'r');
  try { fs.readSync(handle, buffer, 0, length, size - length); } finally { fs.closeSync(handle); }
  return buffer.toString('utf8');
}

// The same words inside a tool's output (a grep, a file read) are not a loop starting, so only
// the two real shapes count: the person's own message that is the command, and a Skill call.
function loopLoadedBy(entry) {
  const content = entry?.message?.content;
  if (entry?.type === 'user') {
    const text = typeof content === 'string' ? content : Array.isArray(content) && content.length === 1 && content[0]?.type === 'text' ? content[0].text : null;
    if (typeof text !== 'string' || !text.trimStart().startsWith('<command-')) return null;
    return text.match(/<command-name>\/ua:([a-z0-9-]+-loop)<\/command-name>/u)?.[1] ?? null;
  }
  if (entry?.type === 'assistant' && Array.isArray(content)) {
    const skills = content.filter((part) => part?.type === 'tool_use' && part.name === 'Skill')
      .map((part) => String(part.input?.skill ?? '').match(/^\/?ua:([a-z0-9-]+-loop)$/u)?.[1]).filter(Boolean);
    return skills.at(-1) ?? null;
  }
  return null;
}

/** A main-session step a loop's start check must come before: a UnifyApps agent, a browser walk or a device. */
export function isLoopStep(input) {
  if (input?.agent_type) return false; // the dispatch of that agent was already checked
  const tool = String(input?.tool_name ?? '');
  if (['Task', 'Agent'].includes(tool)) {
    const agent = String(input?.tool_input?.subagent_type ?? '');
    return agent.startsWith('ua:');
  }
  if (tool === 'Bash') return BROWSER_OR_DEVICE.test(String(input?.tool_input?.command ?? '').replace(BROWSER_INSTALL, ''));
  return tool.startsWith('mcp__argent__');
}

/**
 * The refusal for a loop step taken before the loop's start check passed, else null.
 * A step outside a loop (a chat change) is never held. Any failure here lets the call
 * through: this must never stop work because of its own bug.
 */
export function startCheckDenyReason(input, { lastLoop = lastLoopLoaded, records = readStartChecks } = {}) {
  try {
    if (!isLoopStep(input)) return null;
    const loaded = lastLoop(input?.transcript_path);
    if (!loaded) return null;
    const answer = records(input?.session_id)[loaded.loop];
    const fresh = answer && (!loaded.at || Date.parse(answer.checkedAt) >= Date.parse(loaded.at));
    if (fresh && answer.status === 'ok') return null;
    const run = `${START_CHECK} run --loop ${loaded.loop}`;
    if (fresh) return `The start check for ${loaded.loop} answered "${answer.line}". Do that step, then run it again: ${run}. Nothing in this loop runs until it answers START ok.`;
    return `${loaded.loop} has not run its start check yet. Run it now, once, before any builder, browser or device step: ${run}, with --run <the run folder> when it already exists (skills/native-loops/loop-preflight/references/start-check.md). A START stop line ends the run with its one step; a warning is said once and the run goes on.`;
  } catch { return null; }
}
