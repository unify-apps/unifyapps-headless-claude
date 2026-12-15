# reproduce

## Job

Each issue of this piece seen failing again before anything is touched: its run read step by step, then run again
with an input of the same shape on seed records, and the first layer that explains the failure named.

## Do

1. **The issues.** From `R/intake/brief.md` and the piece's `tickets` in `R/scope.json`: one issue per failed run,
   ticket or wrong output, numbered `1`, `2`, … A failed run with no id: the newest failed run from
   `mcp__plugin_ua_automation-code__list_workflow_runs`.
2. **Read the run.** `mcp__plugin_ua_automation-code__inspect_workflow_run` on it (every step's input, output,
   error and timing) into `R/<piece>/issues/<n>/run.md`. A wrong output with no run named: the run that wrote it.
3. **The steps file.** `R/<piece>/accept/<n>/steps.json`, in the shape the
   [automation build loop's prove](../../automation-build-loop/nodes/prove.md) § Know this shows: `line` is what
   the automation should do (the PRD line from `R/<piece>/prd.md` word for word when one covers it, else the
   person's words), `prefix` `ZZ_LOOP_<piece>_<MMDDHHMM>`, `seed` the records the input needs, rebuilt on seed
   records, and `expect` what a good run shows. Never the original record or payload.
4. **Run it once on today's version:**
   `node "${CLAUDE_PLUGIN_ROOT}/loops/automation-build-loop/scripts/prove.mjs" --run "R" --piece <piece> --baseline --json`,
   as a background command. Each `accept/<n>/baseline.md` reads `fail` when the issue showed again.
5. **Not reproduced** (`pass`): change the steps file to what differs (the data, the time, a field that was empty),
   once. Still `pass`: one AskUserQuestion, "I could not make <automation> fail as reported: what differs?", with
   **Try what I say** and **Park it**. Try what I say: change the steps file as they say and run step 4 once more;
   still `pass`, park it. Parked: the issue is listed under `parked` with what the runs showed.
6. **The cause**, cheapest read first, one line each in `R/<piece>/issues/<n>/cause.md`, stopping at the first
   layer that explains the failure: `input` (a field missing or malformed), `step` (its config or code, read with
   `mcp__plugin_ua_automation-code__open_workflow`), `connection` (expired, the wrong account, a permission),
   `outside system` (its own error, a rate limit), `called automation`
   (`mcp__plugin_ua_automation-code__get_workflow_dependencies`, then that automation's own run), `data` (a record
   or a field the automation reads is wrong).
7. Write the proof `R/<piece>/proofs/reproduce.json`.

## Done when

Every issue is reproduced with its cause, or parked with what the runs showed:

```json
{ "found": [{ "id": "1", "run": "<failed run id>", "baseline": "R/p1/accept/1/baseline.md", "layer": "step",
    "cause": "the Find order step filters on the wrong field", "owner": "this piece" }],
  "parked": [{ "id": "2", "why": "not reproduced in 2 runs on seed records; the person said park it" }] }
```

## If it fails

- The prove script refuses a steps file: fix what it names and run it again.
- The run named does not exist or is older than the runs kept: use the newest failed run, and say so.

## Know this

- Every record the script seeds starts with the piece's `ZZ_LOOP_` prefix and goes into the run's undo log, so the
  front door's cleanup deletes it at the end. Never re-run a real send, payment or customer record.
- An `outside system` cause is reported, not fixed here: the issue says what the system answered and who owns it.
- Whether a failure is a bug at all is settled at tasks, as [cause](../../../loop-kit/nodes/fix/cause.md) says: a failure its
  PRD line explains is `as-designed` there, offered as a change.

## Do not

- Change the automation, save anything but seed records, or send a builder.
- Call it a cause without a read that shows it.
