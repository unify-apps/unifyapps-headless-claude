#!/usr/bin/env node
// Turns a screen recording into evidence: frames at a fixed rate plus a timeline of every visible change.
// usage: node frames.mjs <video.mp4> <outdir> [fps=10] [threshold=0.004]
//   <outdir>/f-<seconds>.png   one frame per 1/fps second, named by its time
//   <outdir>/changes.txt       "t=<seconds> score=<0..1>" for each frame that differs from the one before
// A tap's response time is the first change after the tap; "settled" is the last change of the burst.
// A short spike that reverts (blank, flash) shows as two big scores close together.
// Needs ffmpeg on PATH.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/**
 * `x` with `digits` decimals as C's printf("%.<digits>f") writes it: from the
 * double's exact value, an exact half rounded to even. `toFixed` rounds an
 * exact half up, so 0.125 would be "0.13" here and "0.12" from the awk this replaces.
 */
export function cFixed(x, digits) {
  if (!Number.isFinite(x)) return String(x);
  const exact = Math.abs(x).toFixed(100); // every double in range is exact within 100 decimals
  const [whole, fraction] = exact.split('.');
  const kept = fraction.slice(0, digits), rest = fraction.slice(digits);
  let value = BigInt(whole + kept);
  const half = `5${'0'.repeat(rest.length - 1)}`;
  if (rest > half || (rest === half && value % 2n === 1n)) value += 1n;
  const text = value.toString().padStart(digits + 1, '0');
  const out = digits ? `${text.slice(0, -digits)}.${text.slice(-digits)}` : text;
  return x < 0 && /[1-9]/u.test(out) ? `-${out}` : out;
}

/** `printf "%07.2f"`: two decimals, zero-padded to seven characters. */
const frameName = (index, fps) => `f-${cFixed(index / fps, 2).padStart(7, '0')}.png`;

/** The `t=… score=…` lines from ffmpeg's metadata=print output, as the awk filter wrote them. */
export function changeLines(log) {
  let t = '';
  const out = [];
  for (const line of log.split('\n')) {
    const time = /pts_time:[0-9.]+/u.exec(line);
    if (time) t = time[0].slice('pts_time:'.length);
    if (line.includes('scene_score')) {
      const score = line.split('=')[1] ?? '';
      out.push(`t=${cFixed(parseFloat(t) || 0, 3)} score=${cFixed(parseFloat(score) || 0, 4)}\n`);
    }
  }
  return out.join('');
}

function main() {
  const [video, out, fps = '10', threshold = '0.004'] = process.argv.slice(2);
  if (!video || !out) { process.stderr.write('usage: node frames.mjs <video.mp4> <outdir> [fps=10] [threshold=0.004]\n'); process.exit(2); }
  fs.mkdirSync(out, { recursive: true });
  const shell = process.platform === 'win32';
  const first = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', video, '-vf', `fps=${fps},scale=iw/2:-1`, '-frame_pts', '1', path.join(out, 'raw-%06d.png')], { stdio: 'inherit', shell });
  if (first.error) { process.stderr.write(`ffmpeg: ${first.error.message}\n`); process.exit(127); }
  if (first.status !== 0) process.exit(first.status ?? 1);
  const raws = fs.readdirSync(out).filter((name) => /^raw-\d+\.png$/u.test(name)).sort();
  if (!raws.length) { process.stderr.write(`frames: ffmpeg wrote no frames into ${out}\n`); process.exit(1); }
  for (const raw of raws) fs.renameSync(path.join(out, raw), path.join(out, frameName(Number(raw.slice(4, -4)), Number(fps))));
  // ffmpeg prints the scene scores on stderr; the old script merged it with stdout (2>&1).
  const scan = spawnSync('ffmpeg', ['-loglevel', 'info', '-i', video, '-vf', `select='gt(scene,${threshold})',metadata=print`, '-an', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 512 << 20, shell });
  fs.writeFileSync(path.join(out, 'changes.txt'), changeLines(`${scan.stdout ?? ''}${scan.stderr ?? ''}`));
  if (scan.error || scan.status !== 0) process.exit(scan.status ?? 1);
  const frames = fs.readdirSync(out).filter((name) => /^f-.*\.png$/u.test(name)).length;
  const changes = fs.readFileSync(path.join(out, 'changes.txt'), 'utf8').split('\n').length - 1;
  console.log(`frames: ${frames}  changes: ${changes}  -> ${out}`);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
