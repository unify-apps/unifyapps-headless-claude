#!/usr/bin/env node
// Blocks until the explorer has finished more pages than the main thread has already handed to critics,
// or until the explorer writes RUN/EXPLORE_DONE. Run it in the background; it exits to wake the main thread.
// usage: node wait-pages.mjs <RUN> <pages-already-dispatched> [min-new=2]
import fs from 'node:fs';
import path from 'node:path';

const [run, seenArg, minArg = '2'] = process.argv.slice(2);
const seen = Number(seenArg);
const minNew = Number(minArg);
const POLL_MS = 20_000;

/** The pages with a DONE marker, as `<RUN>/pages/<page>`, in name order. */
function donePages() {
  let names = [];
  try { names = fs.readdirSync(path.join(run, 'pages')).sort(); } catch { return []; }
  return names.filter((name) => fs.existsSync(path.join(run, 'pages', name, 'DONE'))).map((name) => `${run}/pages/${name}`);
}

for (;;) {
  const pages = donePages();
  if (fs.existsSync(path.join(run, 'EXPLORE_DONE'))) {
    console.log(`explore finished; pages done: ${pages.length}`);
    process.exit(0);
  }
  const fresh = pages.length - seen;
  if (fresh >= minNew) {
    console.log(`pages done: ${pages.length} (new since last dispatch: ${fresh})`);
    if (fresh > 0) console.log(pages.slice(-fresh).join('\n'));
    process.exit(0);
  }
  await new Promise((resolve) => setTimeout(resolve, POLL_MS));
}
