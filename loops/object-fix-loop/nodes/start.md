# start

## Job

This piece's own part of the start: the object tools loaded and the object saved as it is now, before anything
changes. The front door already made `R`, opened the solution, checked health and ran the start check.

## Do

1. Load every tool this piece calls, in one ToolSearch:
   `select:mcp__plugin_ua_object__get_objects,mcp__plugin_ua_object__get_records,mcp__plugin_ua_object__apply_object_batch,mcp__plugin_ua_object__apply_record_edits`.
2. The object is the piece's `target` in `R/scope.json`. Save it as it is now:
   `node "${CLAUDE_PLUGIN_ROOT}/loops/object-build-loop/scripts/object-loop.mjs" snapshot --object <id> --run "R/<piece>" --json`
   (its fields, types, picklists, indexes, settings and row count, in `R/<piece>/objects-before/`).
3. The PRD, when the brief or the ticket names an app that uses this object and
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd list --json` names one for it:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd get <app> --part prd`
   into `R/<piece>/prd.md`. The tasks step reads it to tell a bug from what the app was built to do.
4. Write the proof `R/<piece>/proofs/start.json`.

## Done when

```json
{ "object": { "id": "<objectId>", "name": "<name>", "rows": 1240 }, "snapshot": "R/p1/objects-before/<objectId>.json",
  "prd": "R/p1/prd.md" }
```

## If it fails

- A tool the ToolSearch reply does not list: say "The object tools are not loaded. Type /reload-plugins, then run
  /ua:repair-loop again.", and stop the run with `R/stop.json`.
- The object is not on the tenant: say so with the name the brief gave, and stop the run with `R/stop.json`.

## Know this

- The snapshot is what retest compares the fixed object with; it is taken here because nothing has changed yet.

## Do not

- Write anything to the tenant, or send a builder.
