# acceptance

A line whose steps save records: read `acceptance-saves.md` before you queue it.

## Job

Each `acceptance` line of `R/<piece>/spec.md` done on a simulator in the Preview app, on the saved draft, as the
test user, and every line of its result read. A line that failed is an issue, owned by whatever is at fault.

## Do

1. Per line `A<n>`, write `R/accept/<piece>/<n>/steps.md` in the steps format of
   [reproduce](../../../loop-kit/nodes/stages/reproduce.md) § What it hands on: `Platform: MOBILE`, the page and
   the route to it ([route map](../../../loop-kit/app/route-map/route-map.md),
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/app/page-routes.mjs"`), each control by display name, `b_…` id and label
   from `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache blocks <pageId> --app-id <appId>`,
   `Signed in as:` the test user, `Writes:`, values that start with `ZZ_LOOP_build_`, `Expect:`, and an `Effects:`
   block for the records and automation runs the steps must leave.
2. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" queue add --run "R" --platform mobile --kind acceptance --steps R/accept/<piece>/<n>/steps.md --page <pageId> --page-name "<Page>" --version draft --app <appId> --endpoint <endpoint> --bundle-id <bundleId> --test-user <user> --sign-in-flow <flow>`.
3. Serve as [the test runners](refresh-runners.md) say.
4. On each result, `R/accept/<piece>/<n>/run-<k>/result.md`: fill every `not checked` row from this session,
   read-only, then its footer.
   - `run` row: `mcp__plugin_ua_automation-code__list_workflow_runs` for that automation, the first run after
     the end time of its step, then `mcp__plugin_ua_automation-code__inspect_workflow_run` on it.
   - `record` row: `mcp__plugin_ua_object__get_records` with its object id and record id or filter, `limit` 5.
5. A failed line: find its layer, the cheapest read first: the control's event and action
   (`node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache events <pageId> --app-id <appId>`),
   the data source and its call, the automation's run, the record, an AI agent's settings
   (`mcp__plugin_ua_agent-builder__get_agent`). One issue per failed line, id `<piece>:A<n>` and `line` `A<n>`,
   owner the piece that changes the entity at fault (this piece for an event, an action or a source), else that
   entity's target (`automation:Leave sync`); `what` the row that failed and the read that found the layer.
6. **Issues.** Each issue this piece owns: a fix round as [fix](fix.md) says, then refresh and this step again
   from step 1. An issue owned by anything else, an issue past the `limit` line the steps command prints for this
   step: [escalate](escalate.md).
7. Write the proof `R/<piece>/proofs/acceptance.json`.

## Done when

The proof holds `issues` and `lines`: one `{ "id": "A1", "result", "verdict" }` per acceptance line, `result`
the full path of its last `result.md`, whose footer reads `passed a · failed b · not checked 0`, and `verdict`
`passed` (no failed row), `failed` (an issue of the same line) or `not proven on a device` (with its read-back).

## If it fails

- A request failed for the environment: [the test runners](refresh-runners.md) step 5; it is not a fix round.
- The steps write and `Writes:` does not say `## For the yes` allowed it: the runner refuses it. Fix the steps file.
- `forbidden datasource`: the line is `not proven on a device`, with that reason and its read-back; the loop never
  publishes.

## Know this

- Queue a line only when what it reaches is live: every automation it calls deployed, every AI agent published.
  The pieces that build them are in this piece's `dependsOn`, so they are built, deploy included, before its tasks go.
- A test runner never changes the steps to make a line pass.

## Do not

- Write to a record with `apply_record_edits`, or brief a builder for these reads.
