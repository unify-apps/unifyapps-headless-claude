# pick

## Job

The app's platform screen URL, and the one exact suite or plan this piece runs, so the triage loop never has to
choose.

## Do

1. Load the Test Studio tools with one ToolSearch:
   `select:mcp__plugin_ua_app-testing__fetch_test_suites,mcp__plugin_ua_app-testing__fetch_test_plans,mcp__plugin_ua_app-testing__fetch_run_executions`.
2. **The app's URL**: its platform screen URL, resolved as
   [`app-test-author`](../../../skills/app-test-author/SKILL.md) resolves a target. Never asked.
3. **The suite or plan.** `mcp__plugin_ua_app-testing__fetch_test_suites` and
   `mcp__plugin_ua_app-testing__fetch_test_plans` on the app; a name in the ask is matched against both. One
   candidate: that one.
4. Ask only what the ask did not name, in one AskUserQuestion: the suite or plan when several are candidates, up to
   four options, the ones run most recently first, each with "<cases> cases, last run <date or none>:
   <passed>/<total>"; and the app, in the same question, when several apps match the piece's target.
5. `--heal` in the brief lets the triage loop chain the heal and ticket loops after the run. It is on only when the
   ask says it; never ask.
6. Write the proof `R/<piece>/proofs/pick.json`.

## Done when

```json
{ "kind": "suite | plan", "name": "<the exact name>", "id": "<its id>", "cases": 24, "url": "<platform screen URL>", "heal": false }
```

## If it fails

- A suite with no case cannot run: say so, send the person to `/ua:test-loop build <app>`, and write `R/stop.json`
  as `{ "why": "<piece>: <suite> has no case" }`.

## Know this

- The name handed on is the exact one picked here.

## Do not

- Do not start a run here, and do not write, rewrite or approve a case.
