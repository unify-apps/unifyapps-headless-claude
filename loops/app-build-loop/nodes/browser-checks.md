# browser-checks

## Job

The interaction, a11y and responsive checks of every page this piece built, changed or must retest, each at
1440 and 375, in a browser on the saved draft. What they find that a page change can close is this step's issues.

## Do

1. Per page of `R/<piece>/pages.json`, `<page>` its id (a code app: its route as a slug, `home` for `/`), one
   background command, run as a background Bash call:
   `node "${CLAUDE_PLUGIN_ROOT}/skills/web-loops/web-browser/scripts/page-check.mjs" --browser R/runners/check-<page>/browser --url "<url>" --out-dir R/<piece>/checks/<page>/ --page-id <id> --page-name "<Page>" --widths 1440,375`
   (a code app: no `--page-id`). It opens the page, runs every check at both widths, and prints one JSON line.
2. At once: half of `browsers` (the start proof), rounded down, at least 1. Each page-check takes two browsers:
   its own folder and `<folder>-widths`, which runs the widths beside it. With `browsers` at 1, add `--serial`
   (one browser, twice as long). Start the rest of the pages as the earlier ones finish.
3. On each finish: read `R/<piece>/checks/<page>/result.json` (`pass`, `reasons`, `counts`, `notRun`) and the
   tables of its `issues.md`. Not the "Left out" section below them: inside a Table or Chart block and text
   below the preview's fold are no change of this page's to close, and are not issues. The app shell (menu,
   header, footer) is left out too, unless this piece's tasks change it (an `app` task, or a menu or header
   change in `R/<piece>/tasks.json`): then each app shell line there is an issue of this piece.
4. One issue per counted row of `issues.md`, with an id that stays the same on a later pass:
   `<piece>:<rule> <Page> <block id or element> @<width>` (`p1:W9 Orders b_total @375`). The width is the one
   its expected or actual names (`at 375px`), else its row id's group: `AY1-`, `PR1-` at 1440, `AY2-` at 375.
   - `what`: the rule's words and the expected value. `evidence`: the full path of `issues.md`, then
     `#<row id>`.
   - `owner`: this piece, for every row inside the page. A `DS` row (a data source that failed in the browser)
     takes data.md's id, `<piece>:D-<Page>-<source>`; its owner is this piece for a wrong binding or input, and
     for an error inside the automation it calls, the piece that builds it, else `automation:<name>`.
5. A `notRun` entry: run that page's command once more. Still there, as one issue `<piece>:NR <Page> <check>`,
   `what` its why, `evidence` the full path of `result.json`, owner `preview:<App>` when no page change can
   make it run (a width the preview does not offer), else this piece.
6. Once every page is read: `node "${CLAUDE_PLUGIN_ROOT}/skills/app-verify/scripts/browser.mjs" <browser folder> close` in each `R/runners/check-<page>/browser` and its `-widths` folder.
7. **Issues.** Each issue this piece owns: a fix round as [fix](fix.md) says, then refresh and this step again
   from step 1. An issue owned by anything else, an issue past the `limit` line the steps command prints for this step: [escalate](escalate.md).
8. Write the proof `R/<piece>/proofs/browser-checks.json`.

## Done when

The proof holds `issues` (each with `id`, `owner`, `what`, `evidence`; an empty list when every page passed)
and `results`: the full path of each page's `result.json`, one per page. A page whose result failed or counted
an issue has an issue whose evidence names its folder.

## If it fails

- A `notRun` saying open-page exit 5 (signed out): load `ua:setup` and run its sign-in step, then the page's
  command again.
- open-page exit 7: say its line word for word and stop the run with `R/stop.json`:
  `{ "why": "<piece>: sign-in: <what stopped it>" }`.
- The command exits 2 (bad flags) or 1 (the browser failed before any check): fix the flags or run it once more.

## Know this

- What each rule measures (W1 to W6 interaction, W7 to W11 a11y, W12 to W15 responsive) is in web-browser's
  `references/checks.md`. The checks only read: they hover, press Tab and resize, never click or type.
- page-check writes `result.json` and `issues.md` every time, even when nothing is found; the result file is
  the answer, not the printed line. A page fails on a critical or major counted issue or a check that did not
  run; minor issues still become issues here.
- A page this piece only retests is checked for what this run changed on it (a shared module, the menu).
- A fix round runs the same command with the same `--out-dir`: the files are rewritten, the ids stay.

## Do not

- Start test runner agents or queue requests for these checks: page-check is the whole check.
- Turn a "Left out" line into an issue, except the app shell lines of a piece that changes the shell, or read an
  issues file into this chat beyond the rows the issues need.
