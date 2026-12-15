# finish

## Job

This piece's own part of the finish: its lines for the closing summary. The front door finishes the run from them.

## Do

1. Write `R/<piece>/summary.md` as [piece lines](../../../loop-kit/nodes/front-door/piece-lines.md) says, each line
   from a proof of this piece:
   - the first line `test-run · <agent> · <experiment> · <passed>/<cases> over threshold · <stalled> stalled`;
   - `Exists now:` `results.json`, the report and its copy in Downloads, and the history line in `history.jsonl`;
   - `Next:` the run proof's next command, or the fix loop that took the cases;
   - `## For the PRD`: nothing; `## For the ticket`: nothing.
2. Write the proof `R/<piece>/proofs/finish.json`.

## Done when

```json
{ "summary": "<full path of R/<piece>/summary.md>" }
```

The summary has its first line and both `## For` headings. Every case has its scores or is listed as stalled, the
report and its copy exist, the history line is written, and the cases under threshold are in the fix loop or named
as the next command.

## If it fails

- A proof is missing because the run stopped: say that step as `not run (the run stopped)`.

## Know this

- One experiment run per invocation; a re-run is a new run with its own folder.

## Do not

- Do not write a line from memory, or write to the PRD or the ticket.
