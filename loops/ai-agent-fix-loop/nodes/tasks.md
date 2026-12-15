# tasks

## Job

This piece's fix tasks in `R/<piece>/tasks.json` and its short spec in `R/<piece>/spec.md`, one task per cause
reproduce found.

## Do

1. **Who uses it.** `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" impact ai-agent <id> --change logic --json`:
   the apps and pages that chat with it. The publish step names them.
2. **One task per issue [cause](../../../loop-kit/nodes/fix/cause.md) gave a fix**, none for an `as-designed` or a waiting one:
   - `own` (`instructions`, `knowledge`, `guardrail`, a tool's inputs, `model`): kind `ai-agent`, as
     [kinds](../../../loop-kit/nodes/fix/kinds.md) § AI agent says.
   - `automation:<id>` (a tool's automation at fault): kind `automation`, as kinds § Automation says, deployed
     before the agent is replayed: the agent calls the deployed version.
   - `object:<id>` (the data at fault): kind `object` or `record`, as kinds § Object says.
   Causes on different parts are tasks that run side by side; two on the agent's instructions are one task.
3. **The spec**, `R/<piece>/spec.md` in the shape of
   [the short spec](../../../skills/ua-change/references/short-spec-template.md): `## Requested outcome` the issues
   in the person's words; `## Touches` `ai-agent · <name> · existing`; `## Contract` one line per task;
   `## Ready when` each issue's message answered right, and a `deploy <automation>` line for each automation
   task; `## Assumptions` each parked issue and wrong case, and a
   `Check this:` line for every guess.
4. Write the proof `R/<piece>/proofs/tasks.json`.

## Done when

`R/<piece>/tasks.json` holds one task per cause found, and the proof says so:

```json
{ "tasks": ["t1", "t2"], "chatsWith": ["app:Support desk · page:Help"] }
```

## If it fails

- Every issue was parked or `as-designed`: write no task and no spec. Write this proof with `"tasks": []`, then
  `{ "skipped": true, "why": "every issue was parked: nothing to fix" }` as the proof of `approve`, `fix`,
  `retest`, `scores-after` and `publish`: no plan is saved, nothing is run again on an agent nobody changed, and
  finish lists the parked issues.
- Every issue left waits on another piece's task (`waitsOn` in this step's proof): no task and no spec. Write
  `{ "skipped": true, "why": "its fixes are <p>.<t>" }` as the proof of `approve` only: the `fix` step waits for
  those tasks, then the retest runs as usual.

## Know this

- An agent fix task's body and its before and after messages are [kinds](../../../loop-kit/nodes/fix/kinds.md) § AI agent's, the same ones an app
  or automation piece uses when its cause is an AI agent.
- Every fix is a plan task with a read-back. The main session never saves the agent itself.

## Do not

- Write a task for an issue that was not reproduced, or for a wrong case.
- Put a publish in a fix task: the publish step does it, on the person's yes.
