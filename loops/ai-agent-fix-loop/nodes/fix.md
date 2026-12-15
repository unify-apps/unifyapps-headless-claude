# fix

## Job

The agent builder makes each fix through this piece's own plan, a test message before and after the smallest
change, the saved agent read back. A tool's automation is fixed by the automation agent the same way, with its
test runs.

## Do

1. Send this piece's tasks as [builders](../../../loop-kit/nodes/front-door/builders.md) says: through
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release`, every `send` line it prints, its
   builders in the background. Then go on to another piece's step while they work. Each report, each builder's
   question and each `causeElsewhere` is handled there: a question goes to the person, never answered for them.
2. When every task of this piece is done:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan get <plan> --json`
   for their status, and `mcp__plugin_ua_agent-builder__get_agent` for the saved draft version.
3. Write the proof `R/<piece>/proofs/fix.json`.

## Done when

Every task of this piece is done in the plan, and the proof carries each builder's before and after as its report
quotes them:

```json
{ "tasks": [{ "id": "t1", "status": "done", "before": "<trace id> wrong tool", "after": "<trace id> right" },
            { "id": "t2", "status": "done", "before": "<run id> failed", "after": "<run id> passed", "deployed": 7 }],
  "agent": { "id": "<agentId>", "draft": 10 } }
```

## If it fails

- The builder's test before answered right: the cause is elsewhere. Its report says so; go back to reproduce's
  step 4 for that issue with what the trace showed, then write a new task with `plan revise` as builders says.
- A task failed after its two tries: the next `send` line names it in `next`; do what it says.
- A sign-in that expired, a tenant that does not answer: as builders § If it fails says.

## Know this

- An issue that waits on another piece's task (`waitsOn` in `R/<piece>/proofs/tasks.json`): this step is done only
  when that task is done in that piece's plan (`plan get` on the plan in `R/<p>/plan.json`). A piece with no task of
  its own writes `{ "waited": ["<p>.<t>"] }` as its proof once they all are.
- Only quoted read-backs count: the saved agent read back, the before and after messages with their trace lines.
- An automation task is proven by its own test run, then deployed on its task's `Deploy:` line before the agent
  is replayed: the agent calls the deployed version. Off UAT the deploy waits for the person's yes, asked once here.

## Do not

- Call `mcp__plugin_ua_agent-builder__update_agent` or `mcp__plugin_ua_agent-builder__publish_agent` yourself:
  the builders do, and the publish waits for its own step.
- Run `plan ready` yourself, or write the proof while a task of this plan is not done.
