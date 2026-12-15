# sweep

## Job

The same fault looked for on the solution's other pages, modules and automations, for every issue the retest
verified. Each match is fixed and retested when the person says so, or parked with a reason. Read the
[sweep stage](../../../loop-kit/nodes/stages/sweep.md) § What to search, § A hit is not yet a match and § The
sweep file once.

## Do

1. **Search for the fault, not the place**, per verified issue, as the stage's table says:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache grep "<the value, action or expression the fix changed>"`
   (`--field <path>`, or `--automations`), then read each hit's own config before calling it a match.
2. **The sweep file** `R/<piece>/issues/sweep-<job>-<n>.md`, `<n>` the attempt whose retest passed, written even
   when nothing matched: `- Swept for: <the verified issue ids>`, `- Searched: <each search and its hits>`, then one
   row per match (`SW<g>-01` on, rule `same as <issue id>`, status `open`). Check it with
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" issues lint R/<piece>/issues/sweep-<job>-<n>.md`.
3. **Matches found:** one AskUserQuestion, "The same fault is on <n> other places: <names>. Fix them too?", with
   **Fix each** and **Only list them**, each with what it does.
   - **Fix each**: one [retry](retry.md) round with the matches as issues (a match on a page another piece of the run
     changes goes to that piece; a match on this app's pages joins the job that fixed its source), then
     [retest](retest.md) step 1 for them: a match with a source steps file gets a copy changed to the match
     (`R/<piece>/repro/<match id>/steps.md`, `Flow: none (sweep copy)`) and a `replay`.
   - **Only list them**: each row's status `parked (listed: the person chose not to fix it here)`.
4. **The gate.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" sweep check --run "R/<piece>" --passed <the verified issue ids, or none>`.
   It refuses while a verified issue has no sweep naming it, a sweep file does not lint, or a match is neither
   verified by a retest nor parked with a reason; do what it names, then run it again.
5. Write the proof `R/<piece>/proofs/sweep.json` with the `Same bug elsewhere:` lines it printed.

## Done when

```json
{ "swept": ["RP1-01"], "files": ["R/p1/issues/sweep-page-orders-1.md"], "lines": ["Same bug elsewhere: 1 swept, 2 matches:", "- SW1-01 (same as RP1-01): verified"] }
```

## If it fails

- A match still failing past the `limit` line: [escalate](escalate.md); a park would hide a failure.
- A match's page another session holds: park it with that reason.

## Know this

- An issue the person accepted was not fixed, so it is not swept. A match is never swept again.
- A match that needs an object change or an AI agent publish still waits on that question.

## Do not

- Fix a match the person did not say to fix, or call a hit a match before reading its own config.
