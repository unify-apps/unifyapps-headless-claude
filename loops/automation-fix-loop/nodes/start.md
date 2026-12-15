# start

## Job

This piece's own part of the start: the automation and object tools loaded, the start check for this loop, and
its data row. The front door already made `R`, opened the solution and checked health.

## Do

1. Load every tool this piece calls, in one ToolSearch:
   `select:mcp__plugin_ua_automation-code__open_workflow,mcp__plugin_ua_automation-code__list_workflow_runs,mcp__plugin_ua_automation-code__inspect_workflow_run,mcp__plugin_ua_automation-code__get_workflow_dependencies,mcp__plugin_ua_automation-code__search_workflows,mcp__plugin_ua_automation-code__list_connections,mcp__plugin_ua_object__get_records`.
2. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/adapters/claude-code/preflight/start-check.mjs" run --loop automation-fix-loop --run "R/<piece>" --json`.
   Go on at `START ok`, or at `START pending` when the only row pending is `data`.
3. The data row. The automation is the piece's `target` in `R/scope.json`:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache wf "<name>" --deps`
   names the objects it reads and writes and the outside systems it uses. Then
   `mcp__plugin_ua_object__get_records` with `limit: 1` on each object, and one
   `mcp__plugin_ua_automation-code__list_connections` with `appNames` set to every system it uses.
4. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/adapters/claude-code/preflight/start-check.mjs" data --run "R/<piece>" --result ok --what "<each read, one clause each>" --json`.
5. The PRD, when `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd list --json`
   names one for the automation:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd get <name> --part prd`
   into `R/<piece>/prd.md`. Its acceptance lines say what the automation should do; nothing here changes it.
6. Write the proof `R/<piece>/proofs/start.json`.

## Done when

The proof names the start check's line, each data read as it answered, and the PRD file or `null`:

```json
{ "startCheck": "START ok", "automation": { "id": "<workflowId>", "name": "<name>" },
  "reads": ["get_records OBJ_order limit 1: 1 row", "list_connections Gmail: 1 active"], "prd": "R/p1/prd.md" }
```

## If it fails

- A tool the ToolSearch reply does not list: say "The automation and object tools are not loaded. Type
  /reload-plugins, then run /ua:repair-loop again.", and stop the run with `R/stop.json`.
- `START stop: <what> → <step>`: do the step it names, then run the start check again. When this laptop cannot do
  it, say the step, and stop.
- A connection with no active account: that can be the cause itself. Write
  `start-check.mjs data --run "R/<piece>" --result failed --detail "<system>: no active connection" --json`, say it,
  and go on: reproduce names it as the `connection` layer, and tasks gives it a manual task.

## Know this

- The start check writes `R/<piece>/start-check.json`, so it never overwrites the front door's own in `R`.
- The guard hook holds this loop's first builder until its start check answered, so running it here costs no
  refused builder later.

## Do not

- Write anything to the tenant, or send a builder.
- Read more than one record per object: this only proves the test account reaches the data.
