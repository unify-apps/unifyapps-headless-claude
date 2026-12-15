# kinds: how each kind of thing is fixed and proven

## Job

One place for the rules a fix of each kind follows, whichever fix loop's piece writes the task: the kind's
own fix loop, or a piece whose [cause](cause.md) step found the fault in a thing of that kind. So an automation fixed
from an app piece gets the same proof as one fixed by the automation fix loop.

## Do

Write the task as the section of its kind says, on this piece's own plan, `entity` naming the thing. The builder's own
test before and after, in its task body, is the proof: the main session runs no extra check of its own.

### Automation (`ua:automation-agent`)

- **Callers:** `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" impact automation <id> --change logic --json`.
  Its inputs and outputs stay as they are; an issue that needs one changed uses `--change input` (or `output`), and
  every caller that must change becomes a task of its own, waiting on this one.
- **The task** (`kind: automation`), its body: `Read: open_workflow <workflowId>; the failed run <run id> and
  R/<piece>/issues/<issue>/cause.md.` · `Test run before: the failing case; it must fail as the issue says.` ·
  `Done when: <the line>, with the test run after showing it, and one ordinary case a caller relies on still passing.`
  · `The smallest change at the cause; inputs and outputs unchanged. Reuse: <the line>. Never deploy, never delete a
  record.` · `Read back: open_workflow for the saved code and version; the before and after run ids.` The builder
  loads `automation-run-debugging`, `automation-testing`, `automation-runtime`, `resiliency`, `data-fetching` and
  `node-inputs-and-pills` as the issue needs.
- **Deploy:** callers run the deployed version. On a UAT tenant it deploys once the test run after passed (the
  automation fix loop's deploy step, or a `Deploy:` line on the task elsewhere); off UAT it waits for the person's
  yes, asked once. The spec's `## Ready when` names `deploy <automation>`.
- The automation fix loop's own piece, where the automation is the whole job, adds its seed-record replay, the
  other acceptance lines, every caller's run and the best-practice report; a task from another piece does not.

### AI agent (`ua:agent-builder`)

- **Before and after**, by the builder in its task: the issue's message sent again with `send_test_message` (the turns before it with
  `send_test_messages`), with the `userId` and `chatSource` of `R/<piece>/replay.json` (from an app piece: the person
  signed in, in the chat the page uses), and its trace read.
- **Who chats with it:** `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" impact ai-agent <id> --change logic --json`.
- **The task** (`kind: ai-agent`): `Read: get_agent <agentId>; R/<piece>/issues/<issue>/` · `Test before: the same
  message; it must go wrong as answer-before.md shows.` · `Done when: <what the agent should do>, with the test message
  after and its trace showing it, and one ordinary message the pages rely on still right.` · `The smallest change at
  the cause: the instructions, a tool or its inputs, the knowledge. Never a new model or a guardrail change unless the
  issue names it. Never publish.` · `Read back: get_agent for the saved draft; the before and after answers.`
- **Publish:** pages chat with the published version. The publish is asked once the after message passed, as the
  [AI agent fix loop's publish](../../../loops/ai-agent-fix-loop/nodes/publish.md) does; kept as a draft, its issues
  are `fixed (saved, not published)`.

### Object (`ua:fde-agent`)

- **Who uses it:** `R/<piece>/dependents.json` when this piece's reproduce saved one; else
  `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" impact object <id> --change logic --json`.
- **Ask first:** one AskUserQuestion, "Change <object>? <the change>. Used by: <the pages and automations that use it>",
  with **Change it** and **Not now**; on Not now its issues stay open with that answer. Ask nothing when the person's
  words name this exact change and no user would break: none saves the object without a field made required, or
  reads a value removed or retyped.
- **The task** (`kind: object`, rows: `kind: record`): the smallest change, add and never remove, unless the answer
  named a removal; a field removed or renamed waits on its own delete dialog. Rows that take 10 write calls or more
  are a one-off automation, as the object build loop's [plan-big-load](../../../loops/object-build-loop/nodes/plan-big-load.md) says.
- **After:** the object read back live: the field, its type, the picklist codes, or the rows by key.

### A page

Only an app or mobile app piece proves a page, in a browser or on a device. A page found at fault by an automation,
AI agent or object piece is `outside`: escalate names the app, with the evidence, and offers **Fix <owner>**.

## Done when

Each task of another kind carries its kind's before check, its body lines and its after checks.

## If it fails

- A before check passes (the thing is not at fault): back to the issue's cause with what it showed.

## Know this

- A cause in another kind is this piece's task: no new piece and no other fix loop.

## Do not

- Deploy or publish inside a task, or change a thing's inputs, outputs or fields beyond what the issue needs.
