# deploy

**Job.** The version every line proved (with checks off, the one the build read back) is live, and read back. A
drafted task's `Deploy:` line deployed it already; otherwise the deploy is one more task of this piece's plan.

**Do**

1. **Deployed by its build.** When the automation task in `R/<piece>/tasks.json` has a `Deploy:` line, go to
   step 6: its builder deployed the version it tested, and the plan's spec (`deploy <automation>`) covered it.
2. `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" solution context --json`: the tenant is UAT when `environment` starts with `uat`. On UAT the piece's plan
   covers this deploy, whether approve asked or not: ask nothing. Off UAT, or with no environment, ask one
   AskUserQuestion first: "Every acceptance line of <automation> passed. Deploy it to <environment>?" (with checks
   off: "<automation> is built and its builder's test runs held. Deploy it to <environment>?"), with "Deploy" and
   "Keep it as a draft". On "Keep it as a draft", write
   `{ "skipped": true, "why": "the person kept it as a draft" }` to `R/<piece>/proofs/deploy.json`, and stop here.
3. `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan get <plan> --json`. Write `R/<piece>/deploy-tasks.json`: every task of the plan that is not done, and
   one new task with the next unused id and five body lines, as Know this shows, `dependsOn` its last `automation` task.
4. `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan revise <plan> --tasks-file R/<piece>/deploy-tasks.json --reason "deploy <automation>" --impact major --json`,
   plus, when `R/<piece>/spec.md` has no `deploy <automation>` line (always off UAT with checks off), `--ready-when
   "deploy <automation>" --release-yes "<step 2's answer, word for word>"`: both flags or neither, one alone is refused.
5. Send the deploy task as [builders](../../../loop-kit/nodes/front-door/builders.md) says, through
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release`. When its `next` asks the deploy's yes,
   run the `plan confirm` it names: the saved plan (on UAT) or step 2's answer (off UAT) is that yes.
6. Deployed: `mcp__plugin_ua_automation-code__search_workflows` (`nameContains` its name) for its `deployment`,
   `mcp__plugin_ua_automation-code__open_workflow` for the saved version; the proof `R/<piece>/proofs/deploy.json`.

**Done when.** The saved version the lines proved, or with checks off the one the build read back, is the one live:

```json
{ "task": "t7", "automation": { "id": "<workflowId>", "status": "DEPLOYED", "savedVersion": 5, "definitionVersion": 5 } }
```
`task` is the deploy task, or the automation task that deployed itself.

**If it fails**
- Step 1's read-back shows no deployment, or an older version live (a test did not hold): go on from step 2.
- `already names every --ready-when line` (a deploy run again after a fix): run step 4 without the two flags.
- On UAT with no `deploy` line, step 2 asked nothing: the yes is approve's `yes` in `R/<piece>/proofs/approve.json`.
  When that proof has none (approve asked nothing), ask step 2's question first and use its words.
- Another version live, or `PAUSED`: the step is not done. Say what is live in one line; a paused automation stays
  paused until the person resumes it, and the summary says so.
- The deploy task fails twice: the next `send` line names it in `next`; do what it says.

**Know this**

```json
{ "id": "t2", "title": "Deploy Look up order", "kind": "deploy", "dependsOn": ["t1"],
  "entity": { "kind": "automation", "name": "Look up order", "id": "<workflowId>" },
  "proof": "search_workflows shows deployment DEPLOYED with definitionVersion equal to the saved version",
  "body": ["Read: open the automation for its saved version.", "Done when: that saved version is the one deployed.",
    "Deploy exactly that version, with deploy notes that say every acceptance line passed.",
    "Read back: its deployment status and the saved version that went live.", "Report the workflowId, the saved version and the deployment line."] }
```

- `definitionVersion` is the saved version that went live; `deployedVersion` only counts deploys, never compared.
- A fix after this step (in real-event's round) proves again first; this step then runs again with a new task.

**Do not**

- Deploy before every line passed, or in any step but this one and a drafted task's own `Deploy:` line.
- Ask for a deploy on UAT that the plan covers, or twice off it.
