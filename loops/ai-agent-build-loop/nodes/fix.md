# fix

**Job.** One fix round inside `prove`, as [fix round](../../../loop-kit/nodes/front-door/fix-round.md) says: one fix task
for the failed lines this piece owns, on this piece's own plan, sent to the builder that built the agent. Prove
then replays those lines again. This file says only what that task holds.

**Do**

1. Take the issues prove found that this piece owns and that have a round left under the `limit` line the steps
   command prints for prove. The round is `prove-<n>`, as fix round step 2 says.
2. Read each issue in `R/<piece>/proofs/prove.json` and its `R/<piece>/accept/<line id>/` files.
3. Find the part at fault from the trace:

   | The trace shows | At fault | The task uses |
   |---|---|---|
   | the tool offered, never called or called at the wrong moment | the tool's description | `mcp__plugin_ua_agent-builder__update_tools` |
   | the tool not offered | the tool is off or not attached | `mcp__plugin_ua_agent-builder__update_tools`, `mcp__plugin_ua_agent-builder__add_tools` |
   | the knowledge tool not called | the instructions never say to search | `mcp__plugin_ua_agent-builder__update_agent` |
   | the source searched, nothing found | the source | `mcp__plugin_ua_agent-builder__update_knowledge`, `mcp__plugin_ua_agent-builder__resync_knowledge` |
   | a rule in the instructions ignored | the instructions | `mcp__plugin_ua_agent-builder__update_agent` |
   | it answers a topic it must refuse | the denied topics | `mcp__plugin_ua_agent-builder__set_guardrails` |
   | the model call fails on a missing connection | the model | `mcp__plugin_ua_agent-builder__update_agent` with a card from `mcp__plugin_ua_agent-builder__list_models`, read as plan.md § Know this says |

4. The fix task, in `R/<piece>/fixes/<round>.json` beside every task of the plan not yet done (fix round step 3):
   the next unused id, `"kind": "ai-agent"`, this agent as its entity. Its body: each issue with its evidence, the
   part and the tool, and, for a knowledge change, wait until `mcp__plugin_ua_agent-builder__check_knowledge_status`
   says `readyToTest`. Its proof: each failed line's message sent again, with the trace line that shows the change.
5. Revise and send as fix round steps 4 and 5 say. Then write `R/<piece>/fixes/<round>-done.json`, with the
   lines it fixed: `{ "issues": ["p2-N1"], "lines": ["N1"], "tasks": ["t3"], "changed": "<one line>", "readBack": "<the builder's line>" }`,
   and go back to prove step 1 for those lines.

**Done when** the round's done file is written. It is not a step of its own: prove's proof lists the rounds.

**If it fails**

- The fix task failed: write `"failed": "<the error>"` in the round's done file. The line fails again in prove and
  the round counts toward its limit.
- `plan revise` refuses or answers "Wait for running tasks": as fix round § If it fails says.

**Know this**

- Only issues this piece owns are fixed here. An issue of a tool's automation (its own piece) or of anything
  outside the run goes to [escalate](escalate.md): the person decides.
- One fix task per round, however many issues it holds. Past the limit, the person decides.

**Do not**

- Change a line or its check, or the PRD.
- Call a write tool yourself, or publish.
