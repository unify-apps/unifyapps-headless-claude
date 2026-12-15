# fix

**Job.** One fix round for the issues a check step of this piece found (prove, best-practice, run-once,
real-event), run as [fix round](../../../loop-kit/nodes/front-door/fix-round.md) says: its round name, its tasks file
`R/<piece>/fixes/<round>.json`, the revise, the send through the steps command and its done file. This file holds
only this loop's fix task. The check step that read this runs its check again after it.

**Do**

1. Read each issue in `R/<piece>/proof-<step>.json` of the step that found it, and its line's `result.md`,
   `deployed.md` or `best-practice.md`: the step that differed and what it showed.
2. The round's fix task, in `R/<piece>/fixes/<round>.json` beside every task of the plan that is not done: the next
   unused id, kind `automation` on this piece's automation (a `manual` task when the cause is a connection the
   person must fix), `dependsOn` this piece's last done `automation` task (its builder then gets that version's
   result), and a body (Know this).
3. Revise and send it as the fix round says, until the fix task is done.
4. `mcp__plugin_ua_automation-code__open_workflow` for the new saved version. Write
   `{ "issues": ["<id>"], "tasks": ["<id>"], "version": <n>, "changed": "<what the builder changed, one line>" }`
   to `R/<piece>/fixes/<round>-done.json`. Then go back to the check step that sent you here.

**Done when.** The fix task is done in the plan, the new version is read back, and `R/<piece>/fixes/<round>-done.json`
says what changed.

**If it fails**

- `plan revise` refuses the tasks file, or a builder of this plan still works: as the fix round says.
- The fix task fails twice: the next `send` line names it in `next`; do what it says. The round stays open until it
  is done.
- The builder's report names `causeElsewhere`, or the cause is in another piece's target: this round cannot fix it.
  Write `"changed": "nothing: the cause is <target>"`; the check step asks the person, as escalate says.

**Know this**

The fix body:

1. `Read: open_workflow <workflowId>` for the saved code and version.
2. `Done when:` each issue's line or finding holds, in its own words, with what the run showed against it.
3. `Cause:` the step at fault and why, from the result files; the rest of the automation stays as it is.
4. `Never deploy. Never create or delete a record.`
5. `Read back: open_workflow for the new version; the step's code as saved.`

- One fix task holds every issue of the round. A fix never changes an `expect` or a ticket's line to make it pass.
- After a round, the check proves again from prove: best-practice, a deploy and real-event follow when the piece
  runs them.
- An issue gets rounds up to the `limit` line the steps command prints for its check step; past that, the person
  decides (escalate).

**Do not**

- Fix with a write of your own, add a deploy to the fix task, or run `plan ready` yourself.
- Start a round no check step sent you to, or one past the limit without the person's "One more round".
