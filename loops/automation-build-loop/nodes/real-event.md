# real-event

**Job.** Prove the deployed version once through its real trigger: a call to the deployed version, or a real record
change and the run it starts. A schedule, or no run in time, ends "cannot prove here" with the steps to check it.

**Do**

1. The deploy step skipped (`R/<piece>/proofs/deploy.json` says `skipped`): write
   `{ "skipped": true, "why": "not deployed" }` to `R/<piece>/proofs/real-event.json`, and stop here.
2. Add a `deployed` block (Know this) to the steps file of at least one line, the line that best shows the trigger.
3. `node "${CLAUDE_PLUGIN_ROOT}/loops/automation-build-loop/scripts/prove.mjs" --run "R" --piece <piece> --deployed --json`, run in the background: a record trigger's wait is up to 6 minutes. It writes
   `deployed.md` and `deployed.json` beside each steps file, and `R/<piece>/proof-real-event.json`.
4. Exit 4 on a record change whose trigger polls less often than the wait: say so, wait its interval (a background
   `sleep`), then `node "${CLAUDE_PLUGIN_ROOT}/loops/automation-build-loop/scripts/prove.mjs" --run "R" --piece <piece> --deployed --again --json`: it looks once for that run, with no new event.
5. A line still `cannot-prove`, or a schedule: write `R/<piece>/test-steps.md`
   ([cannot prove here](real-event-cannot-prove.md)).
6. A failed line: one round as [fix](fix.md) says, then prove, deploy and this step again. Rounds per line up
   to the `limit` line the steps command prints for this step, counted by its `line`; past that, ask the person as
   [escalate](escalate.md) says.
7. Copy the last `R/<piece>/proof-real-event.json` to `R/<piece>/proofs/real-event.json`, with each answer in
   `answers` and only the lines still failing in `issues`.

**Done when.** Each line with a `deployed` block has the run id of the deployed run with pass or fail, or
`cannot-prove` with why; a failed line is an issue `<piece>-live-A<n>` with `line` `A<n>`.

**If it fails**

- A deployed line fails: step 6's round, never a fix of your own.
- The prove script says the seeded record is gone: something deleted it mid-run. Run `node "${CLAUDE_PLUGIN_ROOT}/loops/automation-build-loop/scripts/prove.mjs" --run "R" --piece <piece> --deployed --json` once more.

**Know this**

| The automation starts on | `deployed` | What the prove script does |
| --- | --- | --- |
| a call (a callable, an API) | `{}` | runs the deployed version with the line's input |
| a record change, or a poll that picks up records | `{ "event": { "seed": [0, 0], "set": { "status": "Shipped" } } }` | seeds fresh records, changes one, and waits up to 6 minutes (`"waitSeconds"` for a longer poll) for the run it starts |
| a schedule at a set time | `{ "schedule": "<when it runs>" }` | nothing: no call starts a schedule by hand, so the line ends cannot prove here at once |

- The deployed run is judged by the line's own `expect`. Its records are fresh (`_live` added to each name, then
  `_live_2` …), so a guard such as "one invoice per order" does not skip them; they go in the run's undo log too.
- A step that failed on another record in the same deployed run is a note in `deployed.md`, not this line's failure,
  when the line's own records came out right. Say each note in the summary.

**Do not**

- Make a second event for the same line: `--again` only looks.
- Delete a test record, or ask to: cleanup deletes them all with one question at the end of the run.
- Wait by ending the turn: the prove script owns the first wait, step 4's background sleep the longer one.
