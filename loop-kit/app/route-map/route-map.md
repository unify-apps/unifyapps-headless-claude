<!-- loop-kit's copy of skills/native-loops/loop-route-map/SKILL.md, kept the same until every loop reads this one. -->

# Native route map

Build the app's navigation graph from page config and list the routes into one page. Reads only. UnifyApps Headless reads follow [shared rules](../../rules/rules.md#unifyapps-headless-ownership); `ua` below is UnifyApps Headless's own CLI, `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs"`.

| Situation | Read | Acceptance |
| --- | --- | --- |
| Routes into a target page | [Build](references/build.md) | `routes.json` written, `notes` read, routes reported as `page > page` with block and event per hop |
| A hop looks wrong: modal, row, condition, back or a field the script misses | [Config fields](references/config-fields.md) | The hop marked with what it needs, or the unconfirmed case named |

Script: `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/app/page-routes.mjs" --help` (Node 22, no packages).

Used by the UnifyApps Headless loops that reach a page on a device, tapping each hop ([loop orchestrator](../../rules/stage-runs.md)).
