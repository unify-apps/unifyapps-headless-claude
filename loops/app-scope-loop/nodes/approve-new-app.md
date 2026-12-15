# approve: the empty app

Read from [approve](approve.md) step 4, for a new app only, once the person said yes.

1. **Its id** is the app slug, free when `mcp__plugin_ua_application-builder__get_app_overview` answers not found; else the person
   picks another.
2. **The task**, in `R/<piece>/tasks.json`, one of:
   - a code app (the kind app-plan wrote, unless the person asked for no-code): `{ "id": "t1", "title": "<name>: the empty code app", "kind": "code-app", "entity": { "kind": "code-app", "name": "<name>" }, "dependsOn": [], "proof": "get_code_app answers the app.", "body": [...] }`
     for `ua:code-app-agent`, its body creating it with `mcp__plugin_ua_code-builder__create_code_app` and reading it back with
     `mcp__plugin_ua_code-builder__get_code_app`;
   - a no-code app: kind `app`, entity `{ "kind": "app", "name": "<name>", "id": "<slug>" }`, its body creating it
     with `mcp__plugin_ua_application-builder__create_app` (`type: WEB`, `baseDeviceVariant: desktop`), storing the
     `app look` line, adding no page, and reading both back with `mcp__plugin_ua_application-builder__get_app_overview`.
3. **The spec**, `R/<piece>/spec.md` in the shape of
   [the short spec](../../../skills/ua-change/references/short-spec-template.md): `## Requested outcome` the empty
   WEB app the tickets build on; `## Touches` `- app · <name> · new` (a code app: `- code-app · <name> · new`);
   `## Contract` the `app look` line from the plan (none for a code app); `## Ready when` "the app exists, its type
   is WEB, and its look is stored" (a code app: "the code app exists and get_code_app answers it").
4. **Save and start.**
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan propose --file R/<piece>/spec.md --tasks-file R/<piece>/tasks.json --go --json`. Write its
   `planId` into `R/<piece>/plan.json` as `{ "plan": "<planId>" }`, then
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" run plan --run "R" --plan <planId>`.
5. Go back to [approve](approve.md) step 5.
