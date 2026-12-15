# escalate

Read from a check step for each issue it cannot close itself, and from the build step for a report that names
`causeElsewhere`.

## Job

The person decides each issue this piece cannot fix, as [escalate](../../../loop-kit/nodes/front-door/escalate.md)
says for every loop: one past its `limit` line, one owned by something outside this piece (another piece of the
run, a thing no piece changes such as `automation:Leave sync`, or `platform` for a renderer bug in the app), or one
a builder's report says is caused elsewhere.

## Do

1. Read each issue in the check step's results: its `what`, its `evidence` (the gaps file, the result folder, the
   acceptance line's row, the review's findings), its owner and the rounds it used; for `causeElsewhere`, the
   entity and evidence the builder named.
2. Ask as the shared escalate steps 2 to 4 say: one AskUserQuestion, one question per issue (more than four: group
   the issues of one page into one question), with **Accept as is**, **Park it**, **One more round** (or
   **Fix <owner>**) and **Stop the run**, each with what it does, none recommended.
3. Write each answer into the check step's proof under `answers`:
   `{ "issue": "<id>", "answer": "accept|park|more|stop", "why": "<their words>" }`. Then go back to the check step
   and write its proof.

## Done when

Every issue left open has an answer in the check step's proof `answers`.

## If it fails

- The person answers in words that fit none of the options: ask once more with their words in the question.

## Know this

- An accepted issue becomes a `Not proven:` line of this piece's summary, with its evidence; a parked one an
  `Open:` line. `stop` ends the run now; finish still runs and offers the cleanup.
- A `platform` issue cannot be fixed in config: accepting it keeps its evidence for the platform team.
- A fault in another piece is fixed on that piece's own plan, only on the person's **Fix <owner>**.

## Do not

- Answer for the person, recommend an option, or accept an issue they did not see.
- Fix another piece's thing, or add a piece to the run, without the person's answer.
