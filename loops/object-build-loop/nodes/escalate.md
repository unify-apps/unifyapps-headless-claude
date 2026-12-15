# escalate

**Job.** Ask the person, once per check, about every issue the check step cannot close itself: one past the
`limit` line the steps command prints for the check, one owned by something this piece does not build (another
piece, or something outside the run), or a failed task whose report names `causeElsewhere`. The check step reads
this file; the steps command never names it.

## Do

1. Read each issue and its evidence file in `R/<piece>/evidence/`.
2. Ask as [escalate](../../../loop-kit/nodes/front-door/escalate.md) says: one AskUserQuestion for all of them, per issue what
   failed, the evidence's own line ("38 of 40 match: 2 rows differ by email") and the rounds used, with **Accept as
   is**, **Park it**, **One more round** (for another owner, **Fix <owner>**) and **Stop the run**, each with what
   it does, none recommended.
3. Add a line per answer to `R/<piece>/escalations.md`, for `finish`: the issue, the answer, the person's reason.
4. Put each answer into the check's proof, `"answers": [{ "issue": "<id>", "answer": "accept|park|more|stop", "why": "<their words>",
   "target": "<object or task name>", "check": "object diff|rows|test run|data source|source|move" }]` (`target` and
   `check` say which proof the finish gate lets go), and leave out of its `issues` each one accepted or parked.

## Done when

Every issue left has an answer in `R/<piece>/escalations.md` and in the check's proof.

## If it fails

As [escalate](../../../loop-kit/nodes/front-door/escalate.md) § If it fails says.

## Know this

- An issue owned by something outside the run that no builder changes (a tool that is down, a compare over 100,000
  rows that checked the count only) gets no fix option. Say what the person can do about it in one line.
- An issue owned by another piece: its fix goes on that piece's own plan, only on the person's answer. That piece
  may still be working: a piece waits for another only until it is built.
- After a move, an accepted user of the old object stays on it.

## Do not

- Ask before the check has run, or ask one issue at a time.
- Answer for the person, or offer a fix that is not a task of a plan.
