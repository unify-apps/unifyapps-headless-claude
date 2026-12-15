# deploy

## Job

The version the retest proved is live, through one more task of this piece's plan, and read back. Pages and
schedules run the deployed version, so a fix that is not deployed fixes nothing the person sees.

## Do

1. `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" solution context --json`:
   the tenant is UAT when `environment` starts with `uat`. On UAT ask nothing. Off UAT, or with no environment,
   one AskUserQuestion first: "The fix of <automation> passed its retest. Deploy it to <environment>?", with
   **Deploy** and **Keep it as a draft**. On **Keep it as a draft**, write
   `{ "skipped": true, "why": "the person kept the fix as a saved draft" }` to `R/<piece>/proofs/deploy.json`,
   and stop here.
2. `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan get <plan> --json`.
   Write `R/<piece>/deploy-tasks.json`: every task of the plan that is not done, and one deploy task with the next
   unused id, as Know this shows, `dependsOn` its last `automation` task.
3. `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan revise <plan> --tasks-file R/<piece>/deploy-tasks.json --reason "deploy <automation>" --impact major --json`,
   plus, when `R/<piece>/spec.md` has no `deploy <automation>` line, `--ready-when "deploy <automation>" --release-yes "<step 1's answer, word for word>"`:
   both flags or neither.
4. Send the deploy task as [builders](../../../loop-kit/nodes/front-door/builders.md) says, through
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release`.
5. Deployed: `mcp__plugin_ua_automation-code__search_workflows` (`nameContains` its name) for its `deployment`, and
   `mcp__plugin_ua_automation-code__open_workflow` for the saved version. Write the proof
   `R/<piece>/proofs/deploy.json`.

## Done when

The saved version the retest proved is the one live:

```json
{ "task": "t3", "automation": { "id": "<workflowId>", "status": "DEPLOYED", "savedVersion": 6, "definitionVersion": 6 } }
```

## If it fails

- `already names every --ready-when line` (a deploy run again after a fix): run step 3 without the two flags.
- On UAT with no `deploy` line in the spec, step 1 asked nothing: the yes is approve's `yes` in
  `R/<piece>/proofs/approve.json`; when that proof has none, ask step 1's question and use its words.
- Another version live, or `PAUSED`: the step is not done. Say what is live in one line; a paused automation stays
  paused until the person resumes it, and the summary says so.

## Know this

```json
{ "id": "t3", "title": "Deploy <automation>", "kind": "deploy", "dependsOn": ["t1"],
  "entity": { "kind": "automation", "name": "<name>", "id": "<workflowId>" },
  "body": ["Read: open the automation for its saved version.", "Done when: that saved version is the one deployed.",
    "Deploy exactly that version, with notes naming the issues it fixes.",
    "Read back: its deployment status and the saved version that went live."] }
```

- `definitionVersion` is the saved version that went live.

## Do not

- Deploy before the retest passed, or in any step but this one.
- Ask on UAT, or ask twice off it.
