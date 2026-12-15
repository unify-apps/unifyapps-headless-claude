# finish

## Job

This piece's own part of the finish: its lines for the closing summary. The front door finishes the run and its
plan from them.

## Do

1. Write `R/<piece>/summary.md` as [piece lines](../../../loop-kit/nodes/front-door/piece-lines.md) says, each line
   from a proof of this piece:
   - the first line `test-automate · <agent> · <items> items · <metrics> metrics · experiment <id>`;
   - the cases that could not be made into an item, each with the check no metric can express;
   - `Exists now:` `evaluation.json`, with its path;
   - `Next: /ua:test-loop run <agent>`;
   - `## For the PRD`: nothing; `## For the ticket`: nothing.
2. Write the proof `R/<piece>/proofs/finish.json`.

## Done when

```json
{ "summary": "<full path of R/<piece>/summary.md>" }
```

The summary has its first line and both `## For` headings.

## If it fails

- A proof is missing because the run stopped: say that step as `not run (the run stopped)`.

## Know this

- The experiment is ready and not started: the run loop starts it, after its spend question.

## Do not

- Do not write a line from memory, finish the plan, or write to the PRD or the ticket.
