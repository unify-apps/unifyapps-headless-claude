# deletes

**Job.** Make the deletes the job needs (a field, rows, an object), each one asked through the platform's own
`CONFIRM_REQUIRED` gate, then read each one back as gone.

## Do

1. List the deletes from § Expected deletes of `R/<piece>/brief.md` (`R/<piece>/spec.md` on a drafted piece), which approve showed.
2. Make each call with `"dryRun": true` for its count:
   - a field: `mcp__plugin_ua_object__apply_object_batch` with an `apply_object_edits` step holding a
     `remove_fields` op;
   - rows: `mcp__plugin_ua_object__apply_record_edits` with edits whose `op` is `delete`;
   - an object: `mcp__plugin_ua_object__delete_object` with its `expectedRecordCount`.
   A count that differs from the brief: stop, and say both counts to the person before anything is deleted.
3. Make each real call. Each is refused with `CONFIRM_REQUIRED (d_…)` and a summary.
4. One AskUserQuestion: "Delete these <n>? This cannot be undone.", then each summary with its `(d_…)` id on a
   line of its own, word for word as the refusal gives it; options "Yes, delete all <n>" first, then
   "No, keep them".
5. Yes: make the same calls again. Read each one back: a field is gone from
   `mcp__plugin_ua_object__get_objects`, rows by `mcp__plugin_ua_object__get_records` with their `recordIds`, an
   object is listed under `missing` by `mcp__plugin_ua_object__get_objects`.
6. No: nothing is deleted. Each goes under Open in this piece's summary.

## Done when

The proof:
`{ "deleted": [{ "id": "<field, row or object id>", "what": "field status on Ticket", "confirm": "d_…", "gone": true, "via": "mcp__plugin_ua_object__get_objects" }], "declined": [{ "what": "…" }] }`,
written to `R/<piece>/proofs/deletes.json`.

## If it fails

- The yes did not unlock a call (the question changed a summary line): ask again with the lines exactly as
  the refusal gives them.
- A read-back still finds it: make the call once more. Still there: record it under `declined` with what is
  left, and the summary lists it under Open.

## Know this

- One delete question in this step, for every delete the job needs. The test rows of the run are not here:
  the front door's finish offers their cleanup, and the person decides.
- Where AskUserQuestion is not offered, the message ends on the question itself.

## Do not

- Ask your own "Delete these?" before the gate refuses the calls: the gate's question is the only one.
- Add a note to a summary line, or delete anything the brief did not name.
