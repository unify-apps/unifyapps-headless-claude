# finish

## Job

This piece's own part of the finish: the approved conversations written as the list the automate loop reads, and
its lines for the closing summary.

## Do

1. `node "${CLAUDE_PLUGIN_ROOT}/loops/app-discover-test-loop/scripts/cases.mjs" render --cases tests/<agent slug>/design/cases.json --out tests/<agent slug>/design/cases.md --app "<agent name>" --json`.
2. Write `R/<piece>/summary.md` as [piece lines](../../../loop-kit/nodes/front-door/piece-lines.md) says, each line
   from a proof of this piece:
   - the first line `test-design · <agent> · PRD v<n> · <approved> approved · <rejected> rejected · <pending> pending`;
   - the counts;
   - `Exists now:` the files, `cases.json`, `review.html` and `cases.md`, with their paths;
   - `Next: /ua:test-loop build <agent>`;
   - `## For the PRD`: nothing; `## For the ticket`: nothing.
3. Write the proof `R/<piece>/proofs/finish.json`.

## Done when

```json
{ "summary": "<full path of R/<piece>/summary.md>", "casesFile": "<full path of cases.md>" }
```

Every case is approved or rejected, `cases.md` holds the approved ones, and the next command is named.

## If it fails

- `render` exits 1: say its message in one line, fix the file it names, and run it once more.

## Know this

- Reads only: nothing is written to the agent or to Evaluation.

## Do not

- Do not write a line from memory, or write to the PRD or the ticket.
