#!/usr/bin/env node
// The start check as Claude Code runs it: loop-kit/preflight/start-check.mjs does the checks, and this file gives it
// what only Claude Code knows. The four functions below are copies of the ones in
// skills/native-loops/loop-preflight/scripts/start-check.mjs; the twin test keeps them the same.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { main } from '../../../preflight/start-check.mjs';
import { harnessSession } from '../session.mjs';
import { claudeProcessSession } from '../../../../scripts/folder/claude-process.mjs';

/** The newest permission mode the session transcript recorded, read from its tail only: transcripts grow large. */
export function permissionModeOf(transcriptPath) {
  if (!transcriptPath) return null;
  try {
    const size = fs.statSync(transcriptPath).size;
    const length = Math.min(size, 512 * 1024);
    const buffer = Buffer.alloc(length);
    const handle = fs.openSync(transcriptPath, 'r');
    try { fs.readSync(handle, buffer, 0, length, size - length); } finally { fs.closeSync(handle); }
    const modes = [...buffer.toString('utf8').matchAll(/"permissionMode":"([A-Za-z]+)"/gu)];
    return modes.length ? modes[modes.length - 1][1] : null;
  } catch { return null; }
}

// Claude Code moves a transcript to another project folder when the session changes folder (a worktree),
// so the path the SessionStart hook saved can be stale; the file keeps its session id as its name.
export function transcriptOf(sessionId, saved, { configDir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude') } = {}) {
  if (saved && fs.existsSync(saved)) return saved;
  if (!sessionId) return null;
  const projects = path.join(configDir, 'projects');
  try {
    for (const folder of fs.readdirSync(projects)) {
      const file = path.join(projects, folder, `${sessionId}.jsonl`);
      if (fs.existsSync(file)) return file;
    }
  } catch { /* no projects folder */ }
  return null;
}

// The SessionStart hook recorded which Claude Code process runs this session; caffeinate must be tied to it.
function claudeCodePid(sessionId) {
  let pid = process.ppid;
  for (let depth = 0; depth < 8 && pid > 1; depth++) {
    if (claudeProcessSession(pid, { since: 0 }) === sessionId) return pid;
    pid = parentPid(pid);
  }
  return null;
}

function parentPid(pid) {
  try { return Number(execFileSync('ps', ['-o', 'ppid=', '-p', String(pid)], { encoding: 'utf8', timeout: 1000 }).trim()); }
  catch { return 0; }
}

export const claudeCode = {
  sessionId: harnessSession(),
  permissionMode: (sessionId) => permissionModeOf(transcriptOf(sessionId, process.env.UA_TRANSCRIPT_PATH)),
  hostPid: claudeCodePid,
};

// Compare real paths: Node resolves the main module through symlinks (~/.claude/skills links), argv[1] does not.
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  main(claudeCode).catch((error) => { console.error(error.message); process.exit(1); });
}
