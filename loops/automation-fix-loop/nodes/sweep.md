# sweep

## Job

The same fault looked for in the solution's other automations, for every issue whose retest passed. Each match is
fixed and re-run on seed records when the person says so, or parked with a reason. Read the stage text
[sweep](../../../loop-kit/nodes/stages/sweep.md) § A hit is not yet a match and § The sweep file once.

## Do

1. **Search for the fault, not the place**, for each passed issue:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache grep "<the resource, field or expression the fix changed>" --automations`,
   then `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache wf <id>`
   on each hit: a hit is a match only when the same fault is there.
2. **The sweep file** `R/<piece>/issues/sweep-<g>.md`, `<g>` the sweep's number in this piece, written even when
   nothing matched: the issue log's header, `- Swept for: <the passed issue ids>`, `- Searched: <each search and
   its hits>`, then one row per match: id `SW<g>-01` on, rule `same as <issue id>`, page
   `automation <name> · <id>`, region the step, status `open`. Check it with
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" issues lint R/<piece>/issues/sweep-<g>.md`.
3. **Matches found:** one AskUserQuestion, "The same fault is in <n> other automations: <names>. Fix them too?",
   with **Fix each** and **Only list them**, each with what it does.
   - **Fix each**: one [retry](retry.md) round with every match as an issue, one `automation` task per matched
     automation; then a steps file of its own per match, run with
     `node "${CLAUDE_PLUGIN_ROOT}/loops/automation-build-loop/scripts/prove.mjs" --run "R" --piece <piece> --line <n> --json`.
     Each result is one row of `R/<piece>/issues/retest-sweep-<g>.md` (status `verified`, the run id in
     `evidence`). A match still failing past the `limit` line goes to [escalate](escalate.md). Each fixed match is
     deployed as [deploy](deploy.md) deploys this piece's automation, one deploy task per match, asked once off UAT.
   - **Only list them**: each row's status `parked (listed: the person chose not to fix it here)`.
4. **The gate.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" sweep check --run "R/<piece>" --passed <the passed issue ids, or none>`.
   It refuses while a passed issue has no sweep naming it, a sweep file does not lint, or a match is neither
   verified nor parked with a reason; do what it names, then run it again.
5. Write the proof `R/<piece>/proofs/sweep.json` with the `Same bug elsewhere:` lines it printed.

## Done when

`sweep check` passed, and the proof carries its lines:

```json
{ "swept": ["A1"], "files": ["R/p1/issues/sweep-1.md"], "lines": ["Same bug elsewhere: 1 swept, no match."] }
```

## If it fails

- `issues lint` names a cell: fix the row, keep its id.
- A match's automation is another piece's target in this run: park it with that piece's id as the reason; that
  piece fixes it.

## Know this

- The cache holds no TypeScript source: a search matches what a step stores (its resource, inputs, field names
  and expressions).
- An issue the person accepted was not fixed, so it is not swept. A match is never swept again.

## Do not

- Fix a match the person did not say to fix, or call a hit a match before reading its own config.
