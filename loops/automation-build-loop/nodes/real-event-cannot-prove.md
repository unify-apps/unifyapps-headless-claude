# real-event: cannot prove here

Read only when a deployed line ended `cannot-prove`: a schedule, or no run came after the event and after the longer
wait.

**Job.** Leave the person the steps to see the real trigger work, and record that this run could not.

**Do**

1. Write `R/<piece>/test-steps.md`:
   - what the test run already proved on the saved draft, with its run id from `R/<piece>/accept/<n>/result.json`;
   - for a schedule: when it next runs, and where to look (the automation's run history in UnifyApps, the records
     or the message it should leave);
   - for a record change: the record to change and the value, how long the trigger takes to pick it up, and what
     the run should leave;
   - what passing looks like, in the line's own words.
2. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/adapters/claude-code/preflight/start-check.mjs" cannot-prove --run "R/<piece>" --check real-event --reason "<why, in one line>" --json`.
3. Back to the real-event step, step 7: the line stays `cannot-prove` with this why in the proof.

**Done when.** `test-steps.md` holds the steps, and the start check recorded the check it could not run.

**Know this**

- Cannot prove here is not a failure: the run finishes, and the summary says the line is proven on the draft only,
  with the path to `test-steps.md`.
- Never wait for a schedule's own time inside the run.
