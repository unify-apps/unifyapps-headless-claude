# finish

## Job

This piece's own part of the finish: the approved cases written as the scenario list the build test loop hands to
Test Studio, the firing's ledger row, and its lines for the closing summary.

## Do

1. `node "${CLAUDE_PLUGIN_ROOT}/loops/app-discover-test-loop/scripts/cases.mjs" render --cases tests/<app slug>/design/cases.json --out tests/<app slug>/design/cases.md --app "<app name>" --url <app URL> --json`
   writes the approved cases as the scenario list.
2. Record the firing in the ledger, through a file: write `tests/<app slug>/loops/<firing id>/row.json` as
   `{ "loop": "discover-loop", "firingId": "<firing id>", "executionId": "firing:<firing id>", "prdVersion": <n>, "approved": <n>, "rejected": <n>, "pending": <n>, "walked": <n> }`,
   then `node "${CLAUDE_PLUGIN_ROOT}/skills/app-test-author/scripts/loop.mjs" ledger upsert --file tests/<app slug>/loop-ledger.json --row @tests/<app slug>/loops/<firing id>/row.json`.
3. Write `R/<piece>/summary.md` as [piece lines](../../../loop-kit/nodes/front-door/piece-lines.md) says, each line
   from a proof of this piece:
   - the first line `discover-loop · <app> · PRD v<n> · <approved> approved · <rejected> rejected · <pending> pending`;
   - the counts by page and flow, the cases that came from the walk and what it could not cover;
   - the requirements with no case, and why;
   - `Exists now:` the contract, `cases.json`, `cases.md` and the review page, with their paths;
   - `Next: /ua:test-loop build <app>`;
   - `## For the PRD`: nothing (the loop never changes the PRD); `## For the ticket`: nothing (a discover run
     writes no ticket).
4. Write the proof `R/<piece>/proofs/finish.json`.

## Done when

```json
{ "summary": "<full path of R/<piece>/summary.md>", "casesFile": "<full path of cases.md>", "ledger": true }
```

## If it fails

- `ledger upsert` refuses the row: fix the field it names and run it once more.

## Know this

- A run the person stopped still renders the cases approved so far, and the summary lists what is still pending.

## Do not

- Do not write a line from memory, or write to the PRD or the ticket: the front door does the ticket, once.
