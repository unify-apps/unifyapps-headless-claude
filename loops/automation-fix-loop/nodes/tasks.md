# tasks

## Job

This piece's fix tasks in `R/<piece>/tasks.json` and its short spec in `R/<piece>/spec.md`, one task per cause
reproduce found, each naming what it reuses and the callers it must keep working.

## Do

1. **The callers.** `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" impact automation <id> --change logic --json`:
   the pages, AI agents and automations that call it. A fix that must change the inputs or outputs uses
   `--change input` (or `output`) instead, and names every caller that must change with it.
2. **What already does this.** `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache grep "<what the fix needs>" --automations`
   for a step or an automation that already does it. Each task gets `Reuse: <automation or step · id>`, or
   `Reuse: none found (<the searches>)`.
3. **One task per issue [cause](../../../loop-kit/nodes/fix/cause.md) gave a fix**, none for an `as-designed` or a waiting one:
   - `own` (a `step` or an `input` in this automation): kind `automation`, as
     [kinds](../../../loop-kit/nodes/fix/kinds.md) § Automation says.
   - `automation:<id>` (a `called automation` at fault, as reproduce named it): kind `automation` on that automation, as kinds
     § Automation says.
   - `object:<id>` (a record or a field at fault): kind `object` or `record`, as kinds § Object says.
   - `ai-agent:<id>` (an agent this automation calls): kind `ai-agent`, as kinds § AI agent says.
   - `connection`: kind `manual`, the step the person takes (renew it, pick the right account).
   - A caller that must change with the inputs or outputs: one task for its own builder, waiting on this one.
4. **The spec**, `R/<piece>/spec.md` in the shape of
   [the short spec](../../../skills/ua-change/references/short-spec-template.md): `## Requested outcome` the issues
   in the person's words; `## Touches` `automation · <name> · existing`; `## Contract` one line per task;
   `## Ready when` each issue's steps file passing (`accept/<n>`), and `deploy <automation>`; `## Assumptions`
   each parked issue, and a `Check this:` line for every guess.
5. Write the proof `R/<piece>/proofs/tasks.json`.

## Done when

`R/<piece>/tasks.json` holds one task per cause found, `spec.md` names them, and the proof says so:

```json
{ "tasks": ["t1", "t2"], "callers": ["page:Orders", "automation:Nightly sync"], "reuse": ["none found (cache grep \"order total\")"] }
```

## If it fails

- Every issue was parked or `as-designed`: write no task and no spec. Write this proof with `"tasks": []`, then
  `{ "skipped": true, "why": "every issue was parked: nothing to fix" }` as the proof of `approve`, `fix`,
  `retest`, `deploy` and `sweep`: no plan is saved, and finish lists the parked issues.
- Every issue left waits on another piece's task (`waitsOn` in this step's proof): no task and no spec. Write
  `{ "skipped": true, "why": "its fixes are <p>.<t>" }` as the proof of `approve` only: the `fix` step waits for
  those tasks, then the retest runs as usual.

## Know this

- An automation fix task's body, its before check and its after checks are [kinds](../../../loop-kit/nodes/fix/kinds.md) § Automation's, the same
  ones an app or AI agent piece uses when its cause is an automation.
- Every fix is a plan task with a read-back. The main session never saves the automation itself.

## Do not

- Write a task for an issue that was not reproduced and has no cause read back.
- Put a deploy in a fix task: the deploy step does it, once the retest passed.
