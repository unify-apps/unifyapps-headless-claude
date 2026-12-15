# finish

## Job

This piece's own part of the finish: its lines for the closing summary, its feature doc, and every simulator its
test runners hold released. The front door finishes the run, the plans, the PRD and the ticket from these lines.

## Do

1. Write `R/<piece>/summary.md` as [piece lines](../../../loop-kit/nodes/front-door/piece-lines.md) says: its first
   line `app · <App> · …`, `Exists now:` (each page built or changed, as a draft the Preview app shows),
   `Not proven:` (each issue the person accepted in a check proof's `answers`, with its evidence; each source or
   line `not proven on a device`; the recipe's limits), `Open:` (each issue parked; app code the feature needs on
   the phone), `Assumptions:`, then this loop's own lines below, then `## For the PRD` (the requirement this piece
   served, its acceptance lines that passed and the PRD lacks, word for word, each screen added or changed, and
   anything built that differs from the PRD) and `## For the ticket` (what was built, each acceptance line's
   verdict). With checks off, the lines that come from a check say `not run` once, as `Checks: not run`. Every
   line from a proof or a read, none from memory:
   - `Passes:` per page, the visual passes used of the limit and how the last one ended (design way).
   - `Checks:` acceptance lines passed of all, with attempts; realtime lines with their seconds; `By hand:` each
     line the person checks themselves.
   - `Touch feedback:` per page, tappables changed of all.
   - `Loading:` pages with no blank band or shift, of all pages that read a source, with passes.
   - `Built:` the full path of every sheet in `R/shots/sheets/`.
   - `Published: no` and one line: the pages are drafts; a client build (the app's store or test build) runs the
     published app, so the person publishes when it should get them, through UnifyApps Headless's release step.
   - `Advisory:` the lines of `R/<piece>/advisory.md`.
2. A new page or a new feature:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" feature upsert --file R/<piece>/feature.json --json`,
   its fields as `ua:ua-change`'s `references/feature-template.md` says (`name`, `summary`, `entities`, `planIds`,
   `body`).
3. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" queue list --run "R" --json`: no request of this
   piece left `queued` or `running` (cancel each with `queue cancel <id>`), then
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" status`: no reservation whose task names this
   run's runners (`runner <n>`) left; release each one left over, and only those, with
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" release --udid <udid>`.
4. Write the proof `R/<piece>/proofs/finish.json`.

## Done when

The proof holds `summary` (the full path of `R/<piece>/summary.md`, which says `Published: no`), `featureDoc` (its
slug, or null when nothing new needed one) and `simulatorsReleased: true`; the summary has both `## For` headings.

## If it fails

- `feature upsert` refuses the file: fix the field it names and run it once more; still refused, write
  `Feature doc: not saved (<reason>)` in the summary and go on.

## Know this

- The built pages stay drafts. The Preview app runs them, so every page was proven on its draft.
- Moving the app to another environment is a changeset, mostly done by hand; `ua:changeset-manager` helps when
  the person asks.

## Do not

- Publish the app, ask to, or write the PRD or the ticket: the front door does both, once, for the whole run.
- Save a memory line the files already hold.
