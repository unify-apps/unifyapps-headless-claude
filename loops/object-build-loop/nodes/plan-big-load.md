# plan: a big load

Read only when the rows need 10 calls or more of `mcp__plugin_ua_object__apply_record_edits`.

## 10 calls or more, under 1 million rows

- No `record` task. Instead one `automation` task in this piece's own plan (`ua:automation-agent`), waiting on its
  object's task: it builds a batch-load automation for the source file, the object, the key, and the
  `storage_by_unifyapps_bulk_upsert_records_by_id` operation, tried first on the 2 smallest objects when there are
  several, then runs it once on the file as a draft test run and reads the count back. Its body names the object by
  name and id, so the finish gate ties the rows to it.
- No other piece takes the load, so nothing waits on another piece's step.
- Its rows are still proven here: `prove` compares the object with the file by key.

## 1 million rows or more

- The loop does not load them. Write `R/<piece>/load-steps.md`: the steps for the person to load the file themselves
  (the object, the key, the column-to-field pairs, the order of files), and how to check the count afterwards.
- Draft the `object` task when the object is new or changes; no row task and no batch load.
- The proof of `plan` names the file as `loadSteps`; `finish` puts the steps in the closing summary.

## Never

Load rows from the main session, whatever their number: every row write is a plan task with a read-back.
