# build

**Job.** The agent-builder runs this piece's tasks from the piece's own plan, each with its read-back.

**Do**

1. Send this piece's tasks and handle every report, question and fault in another entity as
   [builders](../../../loop-kit/nodes/front-door/builders.md) says. The builders run in the background: go on to the next
   piece that has a step to do, and come back on their reports.
2. A new agent: first write the id its create task read back into `R/<piece>/agent.json` as `id`, once that task
   is done, so prove and publish reach it.
3. When every task is `done` in `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan get <plan> --json`, copy each task's status and the builder's
   `mcp__plugin_ua_agent-builder__get_agent` read-back line into the proof `R/<piece>/proofs/build.json`.

**Done when** the proof lists every task of this piece's plan as done, and the agent read back:

```json
{ "planId": "pl_1", "tasks": [{ "id": "t1", "status": "done" }],
  "agent": { "id": "e_agent_1", "readBack": "get_agent: tools Look up order (enabled), instructions updated" } }
```

**If it fails**

- A task ends `failed` after its two tries: ask the person once, with the builder's error in one line: change
  the task as the error says (its body rewritten through `plan revise`, as [fix round](../../../loop-kit/nodes/front-door/fix-round.md)
  writes a tasks file), or stop the run: write `R/stop.json` as `{ "why": "<piece>: build: <the error>" }`.
- A failed task that names `causeElsewhere` (a tool's automation, or another thing this piece does not build):
  [escalate](escalate.md) asks the person whether to fix it. Never change that thing here.

**Know this**

- The plan is this piece's alone. Its tasks wait in the steps command until its tools' automation pieces are
  built and deployed.
- A `Run plan finish` line is not this step's: the front door's finish finishes every plan once the gate passes.
- An ai-agent task never publishes. The builder's own test message is a smoke test; the acceptance lines are
  prove's.

**Do not**

- Send a builder by hand, or answer a builder's question for the person.
- Call `mcp__plugin_ua_agent-builder__update_agent` or any other write yourself.
- Write the read-back from memory: copy it from `plan get`.
