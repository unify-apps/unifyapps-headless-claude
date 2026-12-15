# retry

## Job

One retry for the issues the retest or a sweep match still shows, run as
the [fix round](../../../loop-kit/nodes/front-door/fix-round.md) says: its round name, its tasks file
`R/<piece>/fixes/<round>.json`, the revise, the send through the steps command and its done file. This file holds
only this loop's fix tasks. The step that sent you here runs its retest again after it.

## Do

1. Read each issue's last result: its row in the newest `R/<piece>/issues/retest-<job>-<n>.md`, with what the
   browser measured (the value at its width, not the design value alone), or its replay's
   `R/<piece>/repro/<issue id>/replay-<n>/`.
2. The round's tasks, in `R/<piece>/fixes/<round>.json` beside every task of the plan that is not done: one task per
   page, module, app shell or entity at fault, kind as [tasks](tasks.md) step 3 says, the next unused id,
   `dependsOn` that job's last done task, and the body of tasks § Know this with `Issues:` the issues still open and
   what the retest measured.
3. Revise and send it as the fix round says, until each task is done. The task goes to the builder that made the
   job's first fix (`SendMessage`), so it keeps what it learned.
4. Write `{ "issues": ["<id>"], "tasks": ["<id>"], "changed": "<one line per task, from its read-back>" }` to
   `R/<piece>/fixes/<round>-done.json`. Then go back to the step that sent you here.

## Done when

Every task of the round is settled in the plan, and `R/<piece>/fixes/<round>-done.json` names them.

## If it fails

- `plan revise` refuses the tasks file, or a builder of this plan still works: as the fix round says.
- The builder's report names `causeElsewhere`, or the cause is in another piece's target: this round cannot fix it.
  Write `"changed": "nothing: the cause is <target>"`; the step that sent you asks the person, as escalate says.

## Know this

- A `regressed` issue is undone first: the round's task puts back what the last task changed on that block.
- A drift check runs on each page after its builder reports, as [fix](fix.md) step 4 says.

## Do not

- Fix with a write of your own, or run `plan ready` yourself.
- Start a round past the limit without the person's "One more round".
