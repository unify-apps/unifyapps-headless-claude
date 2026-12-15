# escalate

## Job

Ask the person once what to do with each issue a step of this piece could not close, as
[escalate](../../../loop-kit/nodes/front-door/escalate.md) says: one past the rounds its `limit` line allows
(`limit`), one whose cause is outside this piece (`outside`: another piece's target, a thing the run does not
change), or a builder report's `causeElsewhere`. This file says only where this loop's issues and evidence are.

## Do

1. For each issue, read what is still wrong: its `answer-after.md` and `trace-after.md`, or the metric in
   `R/<piece>/scores-after.md`, and the last round's `R/<piece>/fixes/<round>-done.json`. Say each in two lines:
   what the agent should do, and what it did in the last replay.
2. One AskUserQuestion, as the shared escalate says: per issue, **Accept as is**, **Park it**, **One more round**
   (for an `outside` issue, **Fix <owner>**, only when a builder can change it) and **Stop the run**, each with what
   it does, none recommended.
3. Write each answer into the step's proof, under `answers`:
   `{ "issue": "<id>", "answer": "accept|park|more|stop", "why": "<the person's words>" }`, and leave each accepted
   or parked issue out of its `issues`. On **Stop the run**, also write `R/stop.json` as
   `{ "why": "<piece>: the person stopped the run at <issue>" }`.

## Done when

Every issue the step could not close has the person's answer in its proof's `answers`.

## If it fails

- The person answers in their own words: take the option they mean; when it is not clear, ask once more.

## Know this

- A case the person calls wrong (the expected answer, not the agent) is parked, named for
  `/ua:test-loop discover <agent>`.
- An accepted issue is listed under `Not proven:`, a parked one under `Open:`.

## Do not

- Start a round past the limit without the person's **One more round**.
- Ask anything else here, recommend an option, or offer one the shared escalate does not name.
