# escalate

**Job.** Ask the person about the lines prove cannot fix on its own, as
[escalate](../../../loop-kit/nodes/front-door/escalate.md) says: a line past the `limit` line the steps command prints for
prove (`limit`), one whose fault is in another piece or outside the run (`outside`), or a build task whose
builder named `causeElsewhere`. Their answers go in the proof of the step that asked. This file says only where
this piece's issues and their evidence are.

**Do**

1. For each issue, read its line in `R/<piece>/lines.json`, its last `R/<piece>/accept/<line id>/result.md` and
   the done files of its rounds in `R/<piece>/fixes/`.
2. Ask as the shared escalate says: one AskUserQuestion, one question per issue (four at most per call), each
   with what still differs and the trace line that shows it. The options are **Accept as is**, **Park it**,
   **One more round** (for an `outside` line, **Fix <owner>**: a fix task on the tool's automation piece, as that
   piece's `fix.md` writes it) and **Stop the run**, each with what it does. Recommend none.
3. Write the answers into prove's proof (the build step's, for a `causeElsewhere` task), under `answers`:
   `[{ "issue": "p2-N1", "answer": "accept|park|more|stop", "why": "<their words>" }]`, and leave each accepted
   or parked issue out of its `issues`.
   - `more`: one more round, as [fix](fix.md) says, then prove step 1 for that line.
   - `stop`: write `R/stop.json` as `{ "why": "<piece>: <line> still fails" }`.

**Done when** every issue prove left has the person's answer in `answers`, and prove can write its proof.

**If it fails**

- The person answers in words that fit no option: ask once more with their words in the question.

**Know this**

- `accept` closes the line as it is: the summary lists it under `Not proven:`. `park` closes it too, and the
  summary lists the line under `Open:`. `stop` ends the run: only finish runs (it offers the cleanup), and every
  line not passed is listed as open.
- A tool's automation is its own piece; a fault in it is fixed on that piece's plan, never on this one's.

**Do not**

- Answer for the person, recommend an option, or ask about a line that passed.
- Change another piece's automation or anything outside the run without the person's answer.
