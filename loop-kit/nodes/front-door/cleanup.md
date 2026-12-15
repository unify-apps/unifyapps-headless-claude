# cleanup

**Job.** Undo the test data the run's builders and checks changed or made. The test rows wait until the person asks
("clean up"): the finish offered them (`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/test-data.mjs" --run "R" --offer-cleanup`), so the person saw the result first. A value a
check changed on a real record is put back at the finish, before the gate passes. Done when nothing is left to undo
that the person asked about or a check changed.

## Do

1. **What is left.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/run/data-undo.mjs" plan --run "R" --json`: one line per change not undone, newest first, each with its entry id.
2. **Undo it yourself, one call per object.** Load `mcp__plugin_ua_object__apply_record_edits` and
   `mcp__plugin_ua_object__get_records` with one ToolSearch (query `select:<name>,<name>`). Send every object's call in one message, newest object
   first: `objectId`, and `edits` with `{ "op": "delete", "recordId": "<id>" }` for each record the run made, and an
   `update` edit putting each changed value back. No plan and no builder: it is a few rows.
3. **One delete question for all of them.** Each call with a delete answers `CONFIRM_REQUIRED (d_…)`. Only once every
   call has answered, ask ONE AskUserQuestion that lists every delete's summary and its `(d_…)` id exactly as the
   replies give them, as `ua:ua-change` § Answers and blocks says. One yes approves them all. Then send the same
   calls again, unchanged, in one message, and ask nothing more.
4. **Read it back.** `get_records` on those ids: each deleted one missing, each changed one as it was. For each:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/run/data-undo.mjs" mark-restored --run "R" --id <entry> --read-back "<the live read>"`, and take it off `R/leftovers.json`.
5. **Kept by the person.** A delete the person said no to, or a restore that failed twice and the person chose to
   keep as it is: take it off `R/leftovers.json` and list it under `kept` with their reason.
6. Write `R/cleanup.json`: what was undone and what the person kept,
   `{ "undone": ["Invoice ZZ_LOOP_build_1: created, deleted"], "kept": [] }`, and say it in one line.

## Done when

`R/leftovers.json` is `[]`, and `R/cleanup.json` lists what was undone and what the person kept.

## If it fails

- A restore fails: it stays in `R/leftovers.json`; try once more, then ask the person: try again, or keep it as it is
  (step 5).
- A record another one looks up is refused: delete the one that looks it up first (the newest first does this).

## Know this

- Only what the undo log names is undone: the records the builders noted and the run made for its checks
  (`ZZ_LOOP_` names), and the values its checks changed. What the plan built stays.
- The undo log holds real record values: never copy them into the summary, a ticket or a comment.
- The person may keep the rows as sample data: the run is finished either way.

## Do not

- Do not ask your own "delete these?" first: the platform's question is the only one, asked once for all of them.
- Do not ask after the first refusal: a delete not sent yet is not waiting, so it would need a second question.
- Do not delete a record the undo log does not name.
- Do not edit `R/leftovers.json` to make a step pass: an entry leaves it only when it is read back undone or the
  person kept it.
