<!-- loop-kit's copy of skills/native-loops/loop-preflight/SKILL.md, kept the same until every loop reads this one. -->

# Loop preflight

The loops run against a tenant that fails often (HTTP 500 ×36, bridge down ×18, AUTH_EXPIRED ×6 in one early build). This block owns the checks every UnifyApps Headless loop run makes before it spends a builder attempt, and the solution profile every loop reads. UnifyApps Headless rules are in [shared rules](../rules/rules.md#unifyapps-headless-ownership). The laptop side (Xcode, the iOS 18 runtime, argent, baguette, the Preview app, ports, the file table) is `loops.mjs doctor` of [the loops](../rules/stage-runs.md), not this block.

| Situation | Read | Acceptance |
| --- | --- | --- |
| A loop's kickoff, before its first builder, browser or device step; or a check this environment cannot run | [Start check](references/start-check.md) | `run` prints `START ok`, or the run stops with one step; a check that cannot run here is recorded with written test steps |
| A builder attempt is about to be spent, or a report says `fetch failed`, `AUTH_EXPIRED` or 5xx | [Health](references/health.md) | `check` prints `ok`, or a status with one next action; nothing is dispatched on anything but `ok` |
| A solution folder needs its profile, or a run reads one | [Profile](references/profile.md) | `validate` exits 0; the profile is `.nebula/loops/profile.json` (a legacy `.agentic-loops/profile.json` moved once); `app.type` is `MOBILE` or `WEB` |
| Passes, tokens, Figma calls and images in a run | [Limits](references/limits.md) | Every limit named with its source; a run that hits one says which |

Scripts live in `scripts/` (`S="${CLAUDE_PLUGIN_ROOT}/loop-kit/preflight"`): `health.mjs` and `profile.mjs`, each answering `--help` (the start check runs from the adapter: `${CLAUDE_PLUGIN_ROOT}/loop-kit/adapters/claude-code/preflight/start-check.mjs`); `scripts/lib/ua-cli.mjs` runs UnifyApps Headless's CLI from this plugin. Node 22 or newer, no packages.

Used by `native-setup` (writes the profile) and by the start of every loop.
