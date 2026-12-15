# finish

## Job

This piece's own part of the finish: its lines for the closing summary, its feature doc, and its browsers
closed. The front door finishes the run, the plans, the PRD and the ticket from these lines.

## Do

1. Write `R/<piece>/summary.md` as [piece lines](../../../loop-kit/nodes/front-door/piece-lines.md) says: its first line
   `app · <App> · …`, `Exists now:` (each page built or changed, with its preview address, and the app's menu items
   added), `Not proven:` (each issue the person accepted in a check proof's `answers`, with its evidence; each
   source with `notProven`; the recipe's limits), `Open:` (each issue parked), `Assumptions:`, then this loop's
   own lines below, then `## For the PRD` (the requirement this piece served, its acceptance lines that passed and
   the PRD lacks, word for word, each screen added or changed, and anything built that differs from the PRD) and
   `## For the ticket` (what was built, each acceptance line's verdict). With checks off, the lines that come
   from a check say `not run` once, as `Checks: not run`. Every line from a proof or a read, none from memory:
   - `Passes:` per page and width, the visual passes used of the limit and how the last one ended (design way).
   - `Checks:` acceptance lines passed of all, with attempts; realtime lines with their seconds; `By hand:` each
     line the person checks themselves.
   - `Browser checks:` per page, interaction, a11y and responsive at 1440 and 375: passed, or what was accepted.
   - `Loading:` pages whose loading gates read back, of all pages that read a source.
   - `Built:` the full path of every sheet in `R/shots/sheets/`.
   - `Published: no` and one line: the pages are drafts; the person publishes when the app should get them,
     through UnifyApps Headless's release step.
   - `Advisory:` the lines of `R/<piece>/advisory.md`.
2. A new page or a new feature: `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" feature upsert --file R/<piece>/feature.json --json`, its fields as
   `ua:ua-change`'s `references/feature-template.md` says (`name`, `summary`, `entities`, `planIds`, `body`).
3. Close every browser this piece opened: `node "${CLAUDE_PLUGIN_ROOT}/skills/app-verify/scripts/browser.mjs" <browser folder> close` in `R/runners/web-data/browser` and in each other browser
   folder under `R/runners/` still open.
4. Write the proof `R/<piece>/proofs/finish.json`.

## Done when

The proof holds `summary` (the full path of `R/<piece>/summary.md`, which says `Published: no`), `featureDoc`
(its slug, or null when nothing new needed one) and `browsersClosed: true`; the summary has both `## For` headings.

## If it fails

- `feature upsert` refuses the file: fix the field it names and run it once more; still refused, write
  `Feature doc: not saved (<reason>)` in the summary and go on.

## Know this

- The built pages stay drafts. The builder preview route runs them, so every page was proven on its draft. The
  app's published address runs the published app.
- Moving the app to another environment is a changeset, mostly done by hand; `ua:changeset-manager` helps when
  the person asks.

## Do not

- Publish the app, ask to, or write the PRD or the ticket: the front door does both, once, for the whole run.
- Save a memory line the files already hold.
