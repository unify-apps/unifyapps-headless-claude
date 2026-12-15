# build

## Job

Every task of this piece's own plan built by its builder, and each page it built read back live. The builders
run in the background: once they are sent, go on to the next piece that has a step to do.

## Do

1. The design way, once: record the person's yes on the design store,
   `node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-design-spec/scripts/store.mjs" approve --app <appId> --words "<approve's yes, or its why when it asked nothing>"`.
2. Send this piece's tasks, and read each builder's report and question, as
   [builders](../../../loop-kit/nodes/front-door/builders.md) says: through
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release`, then each `send` line it prints.
   A builder's question goes to the person; a report with `causeElsewhere` goes to [escalate](escalate.md).
3. After each batch reports, check each existing page it wrote that has a snapshot in `R/<piece>/drift/` (no code
   app):
   `node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-lint/scripts/drift.mjs" check <pageId> --app-id <appId> --since R/<piece>/drift/<pageId>.json --plan <plan>`.
4. Send again after each report until every task of the plan is done in
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan get <plan> --json`.
   With checks on, that includes each page's `page-review`, which the plan runs right after the page's task; a
   review that asks for fixes sends the page back to its builder once by itself.
5. Read each page this piece built live: `mcp__plugin_ua_application-builder__get_page_outlines`, and for a
   page that reads a source `mcp__plugin_ua_application-builder__get_blocks` on its loading gates. Copy one line
   of each read into the proof.
6. Write the proof `R/<piece>/proofs/build.json`.

## Done when

The proof holds `tasks`: the plan ids of the plan's tasks, every one done; and `pages`: one
`{ "id", "name", "readBack" }` per page built (`readBack` the line copied from the live read), with
`loading`: the gate block ids for a page that reads a source. A code app's pages are
`{ "route", "name", "push" }`, `push` the green push line from the agent's report.

## If it fails

- A task failed: write every task of the plan that is not done (`plan get`) into a file, the failed one with its
  body changed to answer its error, then
  `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan revise <plan> --tasks-file <file> --impact absorbed --reason "<task>: <error>" --json`,
  and send again.
- A builder refuses a step only the builder's screens can do: make it a `manual` task through the same revise.
- Drift on a block no task names: written by someone else, say who and stop the run with `R/stop.json`
  (`{ "why": "<piece>: drift: <what stopped it>" }`); written by this run, revise a task to put it back.
- A sign-in that expired, a tenant that does not answer, a plan that is not in progress: builders § If it fails.

## Know this

- Each `ua:app-agent` builder loads `app-design`, `app-craft`, `app-theme` and `app-verify` itself, and runs
  app-verify's config review as its self-check before it reports. Never load them here. With checks off, that
  review, the page's best practice score, the builder gate and one look at 1440 (the light `Check:` line) are
  the page's whole check.
- This plan holds only this piece's tasks: a task that uses another piece's work is held by `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release`
  until that work is done.

## Do not

- Send a builder by hand, or run `plan ready` for this build yourself: only a `send` line keeps a task that waits
  held until its work is done.
- Answer a builder's question for the person, even with its own pick.
- Publish the app, or ask to.
