# approve

**Job.** The plan approval: show the tickets, and for a new agent the empty agent to be made, and get the
person's yes before anything is made or filed. A new agent then saves and starts its one-task plan; an agent that
exists saves no plan.

## Do

1. **One AskUserQuestion**, "File <n> tickets in <project> and create the empty agent <name>?" (an agent that
   exists: no agent line): one line per ticket in build order (`T<n> · <title> · <requirements> · waits for <tickets>`),
   then the Later list and who the tickets are assigned to. Options: **File them** · **Change something** ·
   **Keep for later**.
   - *Change something:* ask for the words, change the PRD or `R/<piece>/tickets.json` as they say (a PRD change
     is one more round of [prd](prd.md)), then ask again.
   - *Keep for later:* write `R/stop.json` (`{ "why": "p1: the person kept the plan for later" }`). Nothing is
     made or filed.
2. **An agent that exists:** write the proof (step 4) with `"plan": null`. Nothing else here.
3. **A new agent:** its one-task plan.
   1. `R/<piece>/tasks.json`: one task, `{ "id": "t1", "title": "<name>: the empty agent", "kind": "ai-agent", "entity": { "kind": "ai-agent", "name": "<name>" }, "dependsOn": [], "proof": "get_agent reads the agent back with its model, persona and instructions skeleton.", "body": [...] }`,
      its body: `Build:` the agent with `mcp__plugin_ua_agent-builder__create_agent` (the name, the model, the persona and
      the instructions skeleton from T0, word for word), `No tools, knowledge or publish: the tickets add them.`,
      `Read back: mcp__plugin_ua_agent-builder__get_agent`.
   2. `R/<piece>/spec.md` in the shape of
      [the short spec](../../../skills/ua-change/references/short-spec-template.md): `## Requested outcome` the
      empty agent the tickets build on; `## Touches` `- ai-agent · <name> · new`; `## Contract` the task's line;
      `## Ready when` "the agent exists and get_agent answers it".
   3. `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan propose --file R/<piece>/spec.md --tasks-file R/<piece>/tasks.json --go --json`. Write its
      `planId` into `R/<piece>/plan.json` as `{ "plan": "<planId>" }`, then
      `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" run plan --run "R" --plan <planId>`.
4. Write the proof `R/<piece>/proofs/approve.json`. A new agent: then
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release` and its `send` line, as build says.

## Done when

```json
{ "plan": "e_…", "asked": true, "yes": "<their answer, in their words>", "prdVersion": 1 }
```

An agent that exists: `"plan": null, "why": "the agent exists, so this piece makes nothing and saves no plan"`.

## If it fails

- `plan propose` refuses the spec or the task: fix the line it names and run it again; never ask again.
- `--go` fails: say the real error in one line, fix it, and run `--go` again.

## Know this

- This question is asked every time, whatever `R/scope.json` says about approval: nothing is made or filed
  before it.
- The yes covers the empty agent and the filing only. A tool, a knowledge set, a publish or a delete is never
  part of it.

## Do not

- Do not send the builder yourself: only the `send` line `--release` prints.
- Do not ask the question twice: a proof here means the person already said yes.
