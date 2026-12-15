# finish

## Job

This piece's own part of the finish: its lines for the closing summary. The front door finishes the run from them.

## Do

1. Write `R/<piece>/summary.md` as [piece lines](../../../loop-kit/nodes/front-door/piece-lines.md) says, each line
   from a proof of this piece:
   - the first line `test-build · <app> · <saved> saved · <parked> parked · <authored> authored, not submitted`;
   - one line per parked case, with its reason;
   - `Next: /ua:test-loop run <app>`;
   - `## For the PRD`: nothing (a test build changes no requirement); `## For the ticket`: nothing (a test build
     writes no ticket).
2. Write the proof `R/<piece>/proofs/finish.json`.

## Done when

```json
{ "summary": "<full path of R/<piece>/summary.md>" }
```

The summary has its first line and both `## For` headings.

## If it fails

- A proof is missing because the run stopped: say that step as `not run (the run stopped)`.

## Know this

- The front door's finish copies these lines into the closing summary and runs the self-review.

## Do not

- Do not write a line from memory, or write to the PRD or the ticket: the front door does both, once.
