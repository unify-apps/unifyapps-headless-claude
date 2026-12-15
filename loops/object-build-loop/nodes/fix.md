# fix

**Job.** One fix round for the issues a check step (`prove`, `rescan`) found that this piece owns: one fix task on
this piece's own plan, sent to the builder that built the item, then that check runs again. The check step reads
this file; the steps command never names it.

## Do

1. Run the round as [fix round](../../../loop-kit/nodes/front-door/fix-round.md) says: only issues this piece owns (`owner` is
   `<piece>`) and still under the `limit` line the steps command prints for the check; the round `<check>-<n>`;
   the tasks file `R/<piece>/fixes/<round>.json`; `plan revise`; the send through the steps command; and
   `R/<piece>/fixes/<round>-done.json`. An issue owned by anything else, another piece or something outside the
   run, or past its limit: ask the person, as [escalate](escalate.md) says; never fix it here.
2. Read each issue's evidence file: the fields that differ, the rows that differ by key, the value a user read back.
3. The round's fix task, with the next free id:
   - kind `object`, `record` or `governance` for the item at fault, or the kind of the repoint task at fault after a
     move (`automation`, `page-bind`, `code-app`);
   - body: what the evidence showed, what to change, and only that (the 3 rows by key, the field's type);
   - proof: the read-back that shows it.
4. Then run the check step again from its first step.

## Done when

The fix task is settled in the plan, `R/<piece>/fixes/<round>-done.json` names it, and the check has run again.

## If it fails

- As [fix round](../../../loop-kit/nodes/front-door/fix-round.md) § If it fails says.

## Know this

- An issue keeps its id across rounds, so its rounds add up.
- Rows that differ are rewritten from the source, never deleted and loaded again: a delete needs its own yes.

## Do not

- Fix anything yourself, or send the builder outside the steps command.
- Add a task that deletes: a delete the fix needs goes to the person as an escalation.
