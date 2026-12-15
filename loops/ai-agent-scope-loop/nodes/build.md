# build

**Job.** A new agent only: the agent-builder makes it empty through this piece's one-task plan, and the read-back
proves it exists.

## Do

1. Send the task and read its report as [builders](../../../loop-kit/nodes/front-door/builders.md) says:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release`, then its `send` line. The builder runs in the background; its report wakes
   you.
2. When the task is `done` in `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan get <plan> --json`, copy the agent's id and the builder's
   `mcp__plugin_ua_agent-builder__get_agent` read-back line from it into `R/<piece>/settings.json` as `agentId`.
3. `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" solution refresh --json`, then `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache agent <agentId> --json`: the cache knows the agent.
4. Write the proof `R/<piece>/proofs/build.json`.

## Done when

```json
{ "planId": "e_…", "tasks": [{ "id": "t1", "status": "done" }], "agent": { "id": "e_agent_1", "readBack": "get_agent: model, persona and instructions skeleton" } }
```

## If it fails

- The task ends `failed` after its two tries: ask the person once, with the builder's error in one line: change
  the task as the error says, or stop the run (`R/stop.json` as `{ "why": "p1: build: <the error>" }`).
- The name is taken by another agent: ask the person for another name; never repoint the agent that has it.

## Know this

- A `Run plan finish` line is not this step's: the front door's finish finishes the plan once the gate passes.
- The agent stays a draft with no tools and no knowledge: the tickets add them.

## Do not

- Do not call `mcp__plugin_ua_agent-builder__create_agent` or any other write yourself.
- Do not write the read-back from memory: copy it from `plan get`.
