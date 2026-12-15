# fix

## Job

The automation agent makes each fix through this piece's own plan: a test run before and after the smallest change,
the saved code read back.

## Do

1. Send this piece's tasks as [builders](../../../loop-kit/nodes/front-door/builders.md) says: through
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release`, every `send` line it prints, its
   builders in the background. Then go on to another piece's step while they work. Each report, each builder's
   question and each `causeElsewhere` is handled there: a question goes to the person, never answered for them.
2. A `manual` task (a connection to renew): say its step to the person in one line and wait for their word that it
   is done; then mark it as builders says.
3. When every task of this piece is done:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan get <plan> --json`
   for their status, and `mcp__plugin_ua_automation-code__open_workflow` on the automation for its saved version.
4. Write the proof `R/<piece>/proofs/fix.json`.

## Done when

Every task of this piece is done in the plan, and the proof carries each builder's before and after runs as its
report quotes them:

```json
{ "tasks": [{ "id": "t1", "status": "done", "before": "<run id> failed at Find order", "after": "<run id> passed" }],
  "automation": { "id": "<workflowId>", "version": 6, "name": "<name>" } }
```

## If it fails

- The builder's test run before passed: the cause is elsewhere. Its report says so; go back to reproduce's step 6
  for that issue with what the run showed, then write a new task with `plan revise` as builders says.
- A task failed after its two tries: the next `send` line names it in `next`; do what it says. The step stays open
  until every task is done or the person stops the run.
- A sign-in that expired, a tenant that does not answer, a plan no longer in progress: as
  [builders](../../../loop-kit/nodes/front-door/builders.md) § If it fails says.

## Know this

- An issue that waits on another piece's task (`waitsOn` in `R/<piece>/proofs/tasks.json`): this step is done only
  when that task is done in that piece's plan (`plan get` on the plan in `R/<p>/plan.json`). A piece with no task of
  its own writes `{ "waited": ["<p>.<t>"] }` as its proof once they all are.
- Only quoted read-backs count: the saved code read back, the before and after run ids with their status and the
  step that changed.
- A test run that writes, writes only seed records named with the piece's `ZZ_LOOP_` prefix; the builder logs each
  one it makes as `test record: <object id> <record id> <name>`, so the finish's cleanup offer finds it.

## Do not

- Call `mcp__plugin_ua_automation-code__compile_and_save_workflow` or `mcp__plugin_ua_automation-code__deploy_workflow`,
  change an object or write a record yourself: the builders do.
- Run `plan ready` yourself, or write the proof while a task of this plan is not done.
