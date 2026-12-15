# plan

**Job.** Before approve, draft this piece's tasks in `R/<piece>/tasks.json` and its brief in `R/<piece>/brief.md`. This piece's
approve saves them as its own plan and says the brief. Nothing goes to the tenant here.

## Do

1. Write `R/<piece>/brief.md` from [the brief](../references/brief.md): what the ask gave, Goal, Target, Used by (from
   `R/<piece>/dependents.md`, with the Not checked count), Done when, Expected deletes, For the yes (the one data rule
   the reads could not settle, with options from the reads), Ready when, Repoints and loads, Assumptions.
2. Rows this piece writes from its own list (test records, a fix of named rows): save them now as
   `R/<piece>/rows/<object id>.json`, so `prove` compares the object against the same list.
3. Write `R/<piece>/tasks.json`, a list in the shape `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan create --help` gives, ids `t1`, `t2`, … of this piece,
   in this order:
   - an `object` task per object (fde-agent): every field, key, picklist and index from `R/<piece>/design.md`, by name;
     proof: `mcp__plugin_ua_object__get_objects` reads back every field the body lists. When an automation of
     this run starts on this object's record changes (the ask, or a piece in `R/scope.json`), the body also turns
     on its record-change events: `logging.supportsWebhook` true, the `update_object_settings` step of
     `mcp__plugin_ua_object__apply_object_batch`. Off, the platform refuses to save that automation.
   - a `record` task per object whose row writes take under 10 calls of
     `mcp__plugin_ua_object__apply_record_edits`: the source (the file, or `R/<piece>/rows/<object id>.json`), the key,
     what wins on a difference, the column-to-field pairs; it waits on its object's task.
   - a `governance` task for a value on a user's own record: the user, the property and the value, set with
     `mcp__plugin_ua_application-builder__apply_user_edits`; proof:
     `mcp__plugin_ua_application-builder__get_user_details` reads it back.
4. 10 calls or more of rows, or 1 million rows or more: read [plan-big-load](plan-big-load.md). A move: read
   [plan-move](plan-move.md).
5. Check the file: every id is `t<n>` and used once, every `dependsOn` names a task of this file, and every
   `after` a task of another piece (`p2.t1`).

## Done when

The proof: `{ "tasks": "R/<piece>/tasks.json", "brief": "R/<piece>/brief.md" }`, with `"loadSteps": "R/<piece>/load-steps.md"` when
the person loads the rows, written to `R/<piece>/proofs/plan.json`.

## If it fails

A task id that is not `t<n>`, used twice, or a wait on a task this file does not have: fix `R/<piece>/tasks.json`.
Approve's `plan propose` refuses the rest, naming the task.

## Know this

- A small ask (one object, no rows from elsewhere, nothing uses it) has a brief of Goal, Target and Done when.
- A body is at least five lines, names every field it sets, and never states a count of fields, columns or
  indexes. No placeholder words (TBD, TODO, "similar to").
- A task never deletes: a removed field, rows or an object go to the `deletes` step, so no body names a delete
  tool.
- A task waits only on tasks of this file. What another piece builds is built before this plan's tasks go: name
  it by name and id in the body.

## Do not

- Propose or start the plan, or send a builder: this piece's approve saves its plan.
- Ask the person anything here: open choices go in the brief, and approve asks them.
