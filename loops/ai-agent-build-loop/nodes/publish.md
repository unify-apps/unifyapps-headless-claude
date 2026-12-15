# publish

**Job.** Publish the agent through this piece's own plan, only after the person said Publish at
`offer-publish`, and read the published version back.

**Do**

1. Read `R/<piece>/proofs/offer-publish.json`. On `draft`, write
   `{ "skipped": true, "why": "the person kept the agent as a draft" }` to `R/<piece>/proofs/publish.json`, and
   stop here.
2. `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan get <plan> --json`. Write `R/<piece>/publish-tasks.json` holding
   every task not yet done or skipped, as the plan stores it, and one publish task:

   ```json
   { "id": "t2", "title": "Publish Order Desk assistant", "kind": "publish", "dependsOn": ["t1"],
     "entity": { "kind": "ai-agent", "name": "Order Desk assistant", "id": "<agentId>" },
     "proof": "mcp__plugin_ua_agent-builder__get_agent shows a new published version after the publish",
     "body": ["Read: mcp__plugin_ua_agent-builder__get_agent for the agent and its last published version.",
       "Done when: the agent as it is now is its newest published version.",
       "Publish it with mcp__plugin_ua_agent-builder__publish_agent and confirmed: true.",
       "Read back: mcp__plugin_ua_agent-builder__get_agent shows the new published version.",
       "Report the agentId and the published version."] }
   ```

   Its id is the next number the plan has not used, and it waits on this piece's tasks and fix tasks. The body
   is a list of five lines or more: a shorter one is refused.
3. `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan revise <plan> --tasks-file R/<piece>/publish-tasks.json --impact major --reason "publish <agent>: the person said Publish" --ready-when "publish <agent>" --release-yes "<their words>" --json`.
4. Send it as [builders](../../../loop-kit/nodes/front-door/builders.md) says. The publish waits in `needsYes`: the person
   already said yes at `offer-publish`, so run
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan confirm <plan> <task id> --json`,
   then release again and do what its `send` line's `next` says.
5. When the task is `done` in `plan get`, copy the published version from its read-back into the proof
   `R/<piece>/proofs/publish.json`.

**Done when** `{ "agentId": "e_agent_1", "publishedVersion": 14, "planTask": "t4" }`, or skipped with why.

**If it fails**

- `plan revise` answers "Wait for running tasks": wait for the running builders' reports, then revise.
- The platform refuses for a missing `role` or `goal`: revise the plan once more with an `ai-agent` task that
  sets them, written as [fix](fix.md) writes one, and make the publish task wait on it.

**Know this**

- The tasks file is the whole plan still to do: a task left out is removed from the plan. Done and skipped
  tasks may be left out; plan revise keeps them.
- A body or proof never names a fixed version number: every save moves it.
- Publishing is not deploying. Putting the agent in a channel is not this loop's.

**Do not**

- Call `mcp__plugin_ua_agent-builder__publish_agent` yourself: the agent-builder does, in its publish task.
- Publish on any yes but this piece's own `offer-publish` answer.
