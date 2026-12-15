# start

## Job

This piece's own part of the start: the agent, evaluation and automation tools loaded, the start check for this
loop, and its data row. The front door already made `R`, opened the solution and checked health.

## Do

1. Load every tool this piece calls, in one ToolSearch:
   `select:mcp__plugin_ua_agent-builder__get_agent,mcp__plugin_ua_agent-builder__send_test_message,mcp__plugin_ua_agent-builder__send_test_messages,mcp__plugin_ua_agent-builder__read_trace,mcp__plugin_ua_evaluation__get_run_results,mcp__plugin_ua_evaluation__experiment_scorecard,mcp__plugin_ua_evaluation__start_experiment_runs,mcp__plugin_ua_automation-code__inspect_workflow_run`.
2. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/adapters/claude-code/preflight/start-check.mjs" run --loop ai-agent-fix-loop --run "R/<piece>" --json`.
   Go on at `START ok`, or at `START pending` when the only row pending is `data`.
3. The data row. The agent is the piece's `target` in `R/scope.json`: `mcp__plugin_ua_agent-builder__get_agent`
   for its instructions, model, tools, knowledge and its draft and published versions, into `R/<piece>/agent.md`.
   Then `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/adapters/claude-code/preflight/start-check.mjs" data --run "R/<piece>" --result ok --what "<the read, in one clause>" --json`.
4. The PRD, when `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd list --json`
   names one for the agent:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd get <agent> --part prd`
   into `R/<piece>/prd.md`. Its acceptance lines say what the agent should do; nothing here changes it.
5. **Who to replay as.** The user and channel `R/intake/brief.md` or the ticket names; none named: the person
   signed in, in the web chat, with no question. Ask only when the issue names a role or channel and no user for it:
   one AskUserQuestion, "Which test user should I replay <agent>'s messages as?". Write `R/<piece>/replay.json` as
   `{ "userId": "<id>", "chatSource": "<channel>" }`: every message this piece sends goes as them.
6. Write the proof `R/<piece>/proofs/start.json`.

## Done when

```json
{ "startCheck": "START ok", "agent": { "id": "<agentId>", "name": "<name>", "draft": 9, "published": 8 },
  "experiment": "<experiment id, or null>", "prd": "R/p1/prd.md", "replay": "R/p1/replay.json" }
```

## If it fails

- A tool the ToolSearch reply does not list: say "The agent and evaluation tools are not loaded. Type
  /reload-plugins, then run /ua:repair-loop again.", and stop the run with `R/stop.json`.
- `START stop: <what> → <step>`: do the step it names, then run the start check again.
- The agent read fails: `start-check.mjs data --run "R/<piece>" --result failed --detail "<what failed>" --json`,
  say the step it prints, and stop.

## Know this

- The start check writes `R/<piece>/start-check.json`, so it never overwrites the front door's own in `R`.
- `experiment` is the agent's evaluation experiment, as `get_agent` or the evaluation run the person named shows
  it; the scores steps use it.

## Do not

- Write anything to the tenant, send a test message, or send a builder.
