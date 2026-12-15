# approve: the empty app

Read from [approve](approve.md) step 4, for a new app only, once the person said yes.

1. **Its id** is the app slug, free when `mcp__plugin_ua_application-builder__get_app_overview` answers not found; else the person
   picks another.
2. **The task**, in `R/<piece>/tasks.json`: `{ "id": "t1", "title": "<name>: the empty app", "kind": "app", "entity": { "kind": "app", "name": "<name>", "id": "<slug>" }, "dependsOn": [], "proof": "get_app_overview answers the app as MOBILE, with its look.", "body": [...] }`
   for `ua:app-agent`, its body creating it with `mcp__plugin_ua_application-builder__create_app` (`type: MOBILE`), storing the
   `app look` line, adding no page, and reading both back with `mcp__plugin_ua_application-builder__get_app_overview`.
3. **The spec**, `R/<piece>/spec.md` in the shape of
   [the short spec](../../../skills/ua-change/references/short-spec-template.md): `## Requested outcome` the empty
   MOBILE app the tickets build on; `## Touches` `- app · <name> · new`; `## Contract` the `app look` line from the
   plan; `## Ready when` "the app exists, its type is MOBILE, and its look is stored".
4. **Save and start.**
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan propose --file R/<piece>/spec.md --tasks-file R/<piece>/tasks.json --go --json`. Write its
   `planId` into `R/<piece>/plan.json` as `{ "plan": "<planId>" }`, then
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" run plan --run "R" --plan <planId>`.
5. Go back to [approve](approve.md) step 5.
