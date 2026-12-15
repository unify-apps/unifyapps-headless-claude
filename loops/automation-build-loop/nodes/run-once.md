# run-once

**Job.** Run the proven draft once on the real data and keep what it writes: the one run a load automation exists
for. The front door calls this step `run` only for a piece that loads rows another piece's object needs.

**Do**

1. Read the source and the object from `R/<piece>/design.md` or, on a drafted piece, its `spec.md` (the line that
   names the load) and the workflow id from
   `R/<piece>/proofs/build.json`.
2. Several objects to load: run the smallest first, read its result (step 4), and go on only when it passed.
3. Start the run with `mcp__plugin_ua_automation-code__trigger_workflow_run` (`runType: "workflow_test"`, the draft, with the
   real source as its input). Go on to another piece's step while it runs.
4. Read it with `mcp__plugin_ua_automation-code__inspect_workflow_run` until it ends: its status, and the rows its write step
   reports written and failed.
5. An issue (Done when): one round as [fix](fix.md) says, then prove and best-practice again as their steps do,
   then this step again. Rounds for the piece up to the `limit` line the steps command prints for this step; past
   that, ask the person as [escalate](escalate.md) says.
6. Write `R/<piece>/proofs/run-once.json` (Done when), with the person's answer in `answers` when they gave one.

**Done when.** The proof names the run and what it wrote, and an issue when any row failed:

```json
{ "runId": "<run>", "status": "COMPLETED", "source": "<file or source>", "object": "<object id>",
  "rowsWritten": 50000, "rowsFailed": 0, "issues": [] }
```

A run that did not complete, or with failed rows, has one issue `<piece>-load` (owner this piece, evidence: the run
id and the first failed row's error). The object piece's `prove` then compares the object with the source by key.

**If it fails**

- The run fails part way: the fix round (step 5) changes the draft and runs this step again; the load writes by
  key (Know this), so the rows that landed are written over, not twice.
- The run is still going: say so, wait 10 minutes (a background `sleep 600`), then read it again.

**Know this**

- The load writes by key (`storage_by_unifyapps_bulk_upsert_records_by_id`), so running it again is safe. A load that
  cannot write by key is not run a second time: say so at the escalation.
- The rows it writes are the run's result, not test data: nothing here goes in the undo log, and cleanup leaves them.
- The draft runs: a one-off load needs no deploy. The front door calls `deploy` skip for it unless the person asked
  for the automation to stay.
- 1 million rows or more never reach this step: the object piece hands those steps to the person.

**Do not**

- Run it before `prove` and `best-practice` passed, or on a customer's data the person did not name.
- Add the loaded rows to the undo log, or delete them.
- Start a second run while one is still going.
