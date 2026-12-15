# best-practice

**Job.** Once every line passed, run the platform's best-practice report on the automation: a blocking finding is an
issue the piece fixes, a warning goes in the summary.

**Do**

1. `node "${CLAUDE_PLUGIN_ROOT}/loops/automation-build-loop/scripts/prove.mjs" --run "R" --piece <piece> --best-practice <workflowId> --json`, with the workflowId from `R/<piece>/proofs/build.json`. It calls
   `mcp__plugin_ua_automation-code__get_workflow_best_practice_report`, writes `R/<piece>/best-practice.md`, and
   `R/<piece>/proof-best-practice.json`: one issue per blocking finding, and the warnings.
2. **A blocking finding:** one round as [fix](fix.md) says, then prove every line again as the prove step does
   (`node "${CLAUDE_PLUGIN_ROOT}/loops/automation-build-loop/scripts/prove.mjs" --run "R" --piece <piece> --json`), then step 1 again. Rounds per finding up to the `limit` line the steps command prints for this step, counted by
   its id; past that, ask the person as [escalate](escalate.md) says.
3. Copy the last `R/<piece>/proof-best-practice.json` to `R/<piece>/proofs/best-practice.json`, with each answer
   in `answers` and only the findings still open in `issues`.

**Done when.** The proof names the workflowId and the score, and lists every blocking finding as an issue (an empty
list when none blocks):

```json
{ "workflowId": "<id>", "score": 94, "issues": [{ "id": "p2-bp-CHECK_12", "owner": "p2", "what": "<check> on <step>",
  "evidence": "get_workflow_best_practice_report: high, <description>" }], "warnings": ["<check> on <step>"] }
```

**If it fails**

- The report tool fails: run `node "${CLAUDE_PLUGIN_ROOT}/loops/automation-build-loop/scripts/prove.mjs" --run "R" --piece <piece> --best-practice` once more. Failing again, write
  `{ "issues": [], "workflowId": "<id>", "warnings": ["best-practice report not read: <the error>"] }` to
  `R/<piece>/proofs/best-practice.json`, so the summary says it was not checked.

**Know this**

- A finding blocks when the report marks its impact high or critical. Each blocking finding's issue id is
  `<piece>-bp-<check id>`, the same in every round.
- A fix of a blocking finding is proven again line by line on the fixed version before this report runs again.

**Do not**

- Mark a blocking finding as a warning, or drop one from the proof.
- Fix anything with a write of your own: a fix is a task on this piece's plan, as fix.md says.
