# retry

## Job

One retry for the issues the retest still shows, run as
the [fix round](../../../loop-kit/nodes/front-door/fix-round.md) says for a task, or made by the main session again for a direct
change. The retest runs again after it.

## Do

1. Read each issue still open in `R/<piece>/proofs/retest.json` and what the last count or diff showed.
2. A direct change: read the rows still wrong by the filter, add them to `R/<piece>/direct.json`, and make them as
   [fix](fix.md) step 1 says. A task: the round's task in `R/<piece>/fixes/<round>.json` beside every task of the
   plan that is not done, then revise and send it as the fix round says.
3. Write `{ "issues": ["<id>"], "changed": "<one line>" }` to `R/<piece>/fixes/<round>-done.json`, then go back to
   retest.

## Done when

The round's change is read back, and `R/<piece>/fixes/<round>-done.json` says what changed.

## If it fails

- The cause is a writer outside this piece: this round cannot fix it. Write `"changed": "nothing: the cause is
  <writer>"`; retest asks the person, as escalate says.

## Know this

- A retry never changes an issue's filter or expected value to make it pass.

## Do not

- Start a round no step sent you to, or one past the limit without the person's "One more round".
