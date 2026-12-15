// The preview queue on disk: `.sessions/<id>/preview-queue.jsonl`, one row per
// write the hook saw, append-only so a `tail -F` on it wakes the main session
// once per line and never replays. `preview-queue.cursor.json` beside it holds
// how many lines `preview pending` has handed over. Both the hook (append) and
// the CLI (read, then move the cursor) take the queue's file lock.
import fs from 'node:fs';
import path from 'node:path';
import { atomicFile, withFileLock } from '../lib/session-paths.mjs';
import { pendingRows } from '../lib/preview-queue.mjs';

export const PREVIEW_QUEUE_FILE = 'preview-queue.jsonl';
export const PREVIEW_CURSOR_FILE = 'preview-queue.cursor.json';

export const previewQueuePath = (sessionHome) => path.join(sessionHome, PREVIEW_QUEUE_FILE);

const readLines = (file) => {
  try { return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean); }
  catch { return []; }
};

const readCursor = (file) => {
  try { const value = JSON.parse(fs.readFileSync(file, 'utf8')).consumed; return Number.isSafeInteger(value) && value >= 0 ? value : 0; }
  catch { return 0; }
};

/** Appends the rows to the session's queue. Returns how many it wrote. */
export function appendPreviewRows(sessionHome, rows = []) {
  if (!rows.length) return 0;
  const file = previewQueuePath(sessionHome);
  withFileLock(file, () => {
    fs.appendFileSync(file, rows.map((row) => JSON.stringify(row) + '\n').join(''), { mode: 0o600 });
  });
  return rows.length;
}

/**
 * The rows written since the last call, one per tab (the latest URL wins), in
 * `PREVIEW_TABS` order, and moves the cursor past every line read. Makes the
 * queue file when it is missing, so a `tail -F` started right after has a
 * file to follow.
 */
export function takePendingPreviews(sessionHome) {
  const file = previewQueuePath(sessionHome);
  const cursorFile = path.join(sessionHome, PREVIEW_CURSOR_FILE);
  return withFileLock(file, () => {
    if (!fs.existsSync(file)) fs.closeSync(fs.openSync(file, 'a', 0o600));
    const lines = readLines(file);
    // A queue shorter than the cursor was replaced: read it from the start.
    const consumed = Math.min(readCursor(cursorFile), lines.length);
    const unread = lines.slice(consumed).flatMap((line) => { try { return [JSON.parse(line)]; } catch { return []; } });
    if (lines.length !== consumed) atomicFile(cursorFile, JSON.stringify({ consumed: lines.length, at: new Date().toISOString() }) + '\n');
    return pendingRows(unread);
  });
}
