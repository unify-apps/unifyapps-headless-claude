# fix

## Job

The fix made and read back: the main session's direct changes at once, and this piece's tasks through its own plan.

## Do

1. **Direct changes**, from `R/<piece>/direct.json`, each with `"dryRun": true` first for its count:
   a field or picklist change with `mcp__plugin_ua_object__apply_object_batch`, rows with
   `mcp__plugin_ua_object__apply_record_edits` (200 a call). A count that differs from `rows.json`: stop and say both
   counts. Then the real call, and read it back: `mcp__plugin_ua_object__get_objects` for a field,
   `mcp__plugin_ua_object__get_records` by the keys for rows.
2. **Tasks**, when `R/<piece>/tasks.json` holds any: send them as
   [builders](../../../loop-kit/nodes/front-door/builders.md) says, through
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release`, every `send` line it prints, its
   builders in the background. When every task is done:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan get <plan> --json`.
3. Write the proof `R/<piece>/proofs/fix.json`.

## Done when

Every direct change is read back and every task is done, as the proof says:

```json
{ "direct": [{ "what": "add picklist value shipped to status", "readBack": "status codes: …, shipped" },
  { "what": "37 rows status = shipped", "readBack": "37 of 37 by key" }], "tasks": [{ "id": "t1", "status": "done" }] }
```

## If it fails

- A direct call is refused (a field in use, a value that does not fit): it becomes a task for the FDE agent with the
  refusal quoted, through `plan revise`, as builders says.
- A task failed after its two tries: the next `send` line names it in `next`; do what it says.

## Know this

- An issue that waits on another piece's task (`waitsOn` in `R/<piece>/proofs/tasks.json`): this step is done only
  when that task is done in that piece's plan (`plan get` on the plan in `R/<p>/plan.json`). A piece with no task of
  its own writes `{ "waited": ["<p>.<t>"] }` as its proof once they all are.
- A field removed or renamed, or rows deleted, are the deletes step's, never a direct change.

## Do not

- Delete anything here, or make a change `direct.json` does not name.
- Run `plan ready` yourself.
