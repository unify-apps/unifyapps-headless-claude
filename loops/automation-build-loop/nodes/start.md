# start

**Job.** This piece's own part of the start: the automation and object tools loaded, the start check for this loop,
and its data row. The front door already made `R`, opened the solution and checked health.

**Do**

1. Load every tool this piece calls, in one ToolSearch:
   `select:mcp__plugin_ua_automation-code__find_workflow_examples,mcp__plugin_ua_automation-code__search_workflows,mcp__plugin_ua_automation-code__list_connections,mcp__plugin_ua_automation-code__open_workflow,mcp__plugin_ua_automation-code__trigger_workflow_run,mcp__plugin_ua_automation-code__inspect_workflow_run,mcp__plugin_ua_automation-code__list_workflow_runs,mcp__plugin_ua_object__get_records`.
2. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/adapters/claude-code/preflight/start-check.mjs" run --loop automation-build-loop --run "R/<piece>" --json`. Go on at `START ok`, or at `START pending` when the
   only row pending is `data`.
3. The data row. Find the objects the automation reads and the outside systems it uses: for an existing automation
   (the piece's `target` in `R/scope.json`), `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache wf "<name>" --deps`; for a new one, the objects and
   systems the requirement names. Then `mcp__plugin_ua_object__get_records` with `limit: 1` on each object, and
   one `mcp__plugin_ua_automation-code__list_connections` with `appNames` set to every system it uses.
4. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/adapters/claude-code/preflight/start-check.mjs" data --run "R/<piece>" --result ok --what "<each read, one clause each>" --json`.
5. Write the proof to `R/<piece>/proofs/start.json`.

**Done when.** The proof names the start check's line and each data read, as the reads answered:

```json
{ "startCheck": "START ok", "reads": ["get_records OBJ_order limit 1: 1 row", "list_connections Gmail: 1 active"] }
```

**If it fails**

- A tool the ToolSearch reply does not list: say "The automation and object tools are not loaded. Type
  /reload-plugins, then run /ua:build-loop again.", and stop.
- `START stop: <what> → <step>`: do the step it names, then run `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/adapters/claude-code/preflight/start-check.mjs" run` again. When this laptop cannot do it, say
  the step, and stop.
- A data read fails: `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/adapters/claude-code/preflight/start-check.mjs" data --run "R/<piece>" --result failed --detail "<what failed>" --json`, say the step it
  prints, and stop. A connection with no active account is the same failure.

**Know this**

- The start check writes `R/<piece>/start-check.json`, so it never overwrites the front door's own in `R`.
- The guard hook holds this loop's first builder until its start check answered, so running it here costs no
  refused builder later.
- A new automation's objects may not exist yet (another piece makes them). Read only the ones that exist; name the
  rest in `reads` as "made by <piece>".
- Several active connections for one system pass the data row: the draft picks one (the one the ask names, else
  the first, as a `Check this:` line). Never ask which one here.

**Do not**

- Write anything to the tenant, or send a builder.
- Read more than one record per object: this only proves the test account reaches the data.
