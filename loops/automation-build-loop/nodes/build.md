# build

**Job.** The automation agent builds this piece's tasks through its own plan, each with its read-back.

**Do**

1. Send this piece's tasks as [builders](../../../loop-kit/nodes/front-door/builders.md) says: through
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release`, every `send` line it prints, its
   builders in the background. Then go on to another piece's step while they work. Each report, each builder's
   question and each `causeElsewhere` is handled there: a question goes to the person, never answered for them.
2. When every task of this piece is done:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan get <plan> --json`
   for their status, and `mcp__plugin_ua_automation-code__open_workflow` on the automation for its workflowId and
   saved version.
3. Write the proof to `R/<piece>/proofs/build.json`.

**Done when.** Every task of this piece is done in the plan, and the proof carries the read-back:

```json
{ "tasks": [{ "id": "t3", "status": "done" }, { "id": "t4", "status": "done" }],
  "automation": { "id": "<workflowId>", "version": 4, "name": "<name>" } }
```

**If it fails**

- A task failed after its two tries: the next `send` line names it in `next`; do what it says. The step stays open
  until every task is done or the person stops the run.
- A sign-in that expired, a tenant that does not answer, a plan no longer in progress: as
  [builders](../../../loop-kit/nodes/front-door/builders.md) § If it fails says.
- A builder deployed outside a shell, the deploy task or its task's own `Deploy:` line: record it with
  `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals add --run "R" --key builder-deployed --stage build --reason "<task> deployed <automation> v<n>"`,
  and say it in `R/<piece>/summary.md` at finish.

**Know this**

- Every change is a plan task with a read-back. Something more this piece needs (a setting, a step) becomes a task:
  `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan revise <plan> --tasks-file R/<piece>/revise.json --reason "<what and why>" --impact absorbed --json`,
  with every task of the plan that is not done in the file, plus the new one, sent as step 1 says.
- An `automation-shell` deploys its stub by its own rule. The logic is deployed by its own task's `Deploy:` line (a
  drafted piece on UAT), else by the deploy step's task.
- `automation.version` is the version `open_workflow` answers; the deploy step proves that version went live.

**Do not**

- Call `mcp__plugin_ua_automation-code__compile_and_save_workflow` or `mcp__plugin_ua_automation-code__deploy_workflow`,
  change an object or write a record yourself: the builders do.
- Run `plan ready` yourself, or write the proof while a task of this plan is not done.
