# retry

## Job

One retry for the issues the retest or the scores still show, run as
the [fix round](../../../loop-kit/nodes/front-door/fix-round.md) says: its round name, its tasks file
`R/<piece>/fixes/<round>.json`, the revise, the send through the steps command and its done file. This file holds
only this loop's fix task. The step that sent you here runs its check again after it.

## Do

1. Read each issue: its `answer-after.md` and `trace-after.md`, or the metric that went down in
   `R/<piece>/scores-after.md` with the cases that went down.
2. The round's fix task, in `R/<piece>/fixes/<round>.json` beside every task of the plan that is not done: the next
   unused id, kind `ai-agent` on the agent (kind `automation` when a tool's automation is at fault), `dependsOn`
   this piece's last done task of that kind, and a body (Know this).
3. Revise and send it as the fix round says, until the fix task is done.
4. `mcp__plugin_ua_agent-builder__get_agent` for the new draft version. Write
   `{ "issues": ["<id>"], "tasks": ["<id>"], "draft": <n>, "changed": "<what the builder changed, one line>" }`
   to `R/<piece>/fixes/<round>-done.json`. Then go back to the step that sent you here.

## Done when

The fix task is done in the plan, the new draft is read back, and `R/<piece>/fixes/<round>-done.json` says what
changed.

## If it fails

- `plan revise` refuses the tasks file, or a builder of this plan still works: as the fix round says.
- The builder's report names `causeElsewhere`: write `"changed": "nothing: the cause is <target>"`; the step that
  sent you asks the person, as escalate says.

## Know this

The fix body:

1. `Read: get_agent <agentId>`, and each issue's answer and trace after the last round.
2. `Done when:` each issue's message answered right, with its trace; the ordinary message still right; no metric
   worse than `R/<piece>/scores-before.md`.
3. `Cause:` the layer at fault, from the trace; a change that made another message worse is undone first.
4. `Never publish.`
5. `Read back: get_agent for the new draft; the answers and trace ids after.`

## Do not

- Fix with a write of your own, add a publish to the fix task, or run `plan ready` yourself.
- Start a round past the limit without the person's "One more round".
