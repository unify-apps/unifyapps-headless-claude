# publish

## Job

The fixed agent published on the person's yes, through this piece's own plan, and the published version read
back. A publish changes the agent for everyone who chats with it at once, so it is always asked.

## Do

1. One AskUserQuestion: "Publish <agent>? Everyone who chats with it gets the change at once: <apps and pages from
   R/<piece>/proofs/tasks.json>. Change: <one line>. Tests: <n> messages before wrong, after right." with
   **Publish** and **Keep it as a draft**, each with what it does. On **Keep it as a draft**, write
   `{ "skipped": true, "why": "the person kept the fix as a draft" }` to `R/<piece>/proofs/publish.json`, and stop.
2. `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan get <plan> --json`.
   Write `R/<piece>/publish-tasks.json`: every task not yet done or skipped, as the plan stores it, and one publish
   task with the next unused id, waiting on this piece's tasks and fix tasks (Know this).
3. `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan revise <plan> --tasks-file R/<piece>/publish-tasks.json --impact major --reason "publish <agent>: the person said Publish" --ready-when "publish <agent>" --release-yes "<their words>" --json`.
4. Send it as [builders](../../../loop-kit/nodes/front-door/builders.md) says. The publish waits in `needsYes`: the
   person already said yes in step 1, so run
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan confirm <plan> <task id> --json`,
   then release again and do what its `send` line's `next` says.
5. When the task is `done` in `plan get`, copy the published version from its read-back into the proof
   `R/<piece>/proofs/publish.json`.

## Done when

`{ "agentId": "<agentId>", "publishedVersion": 11, "planTask": "t3", "yes": "<their words>" }`, or skipped with why.

## If it fails

- `plan revise` answers "Wait for running tasks": wait for the running builders' reports, then revise.
- `already names every --ready-when line` (a publish asked again after a fix): run step 3 without the two flags.

## Know this

```json
{ "id": "t3", "title": "Publish <agent>", "kind": "publish", "dependsOn": ["t1"],
  "entity": { "kind": "ai-agent", "name": "<name>", "id": "<agentId>" },
  "body": ["Read: mcp__plugin_ua_agent-builder__get_agent for the agent and its last published version.",
    "Done when: the agent as it is now is its newest published version.",
    "Publish it with mcp__plugin_ua_agent-builder__publish_agent and confirmed: true.",
    "Read back: mcp__plugin_ua_agent-builder__get_agent shows the new published version.",
    "Report the agentId and the published version."] }
```

## Do not

- Publish before the retest passed, or without the person's own yes in this step.
