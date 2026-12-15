# finish

## Job

This piece's own part of the finish: its lines for the closing summary. The front door finishes the run from them.

## Do

1. Write `R/<piece>/summary.md` as [piece lines](../../../loop-kit/nodes/front-door/piece-lines.md) says, each line
   from a proof of this piece:
   - the first line `test-run · <app> · <suite or plan> · <passed>/<cases> passed · <failed> failed · <stuck> stuck`;
   - the stuck executions, each named as a platform problem, never as failed;
   - the report's path;
   - the triage loop's closing line, word for word;
   - `## For the PRD`: nothing (a run changes no requirement); `## For the ticket`: nothing (a test run writes no
     ticket).
2. Write the proof `R/<piece>/proofs/finish.json`.

## Done when

```json
{ "summary": "<full path of R/<piece>/summary.md>" }
```

The summary has its first line and both `## For` headings.

## If it fails

- A proof is missing because the run stopped: say that step as `not run (the run stopped)`.

## Know this

- The tickets `--heal` filed are the triage and ticket loops' own write, after the person's yes.

## Do not

- Do not write a line from memory, or write to the PRD or the ticket: the front door does both, once.
