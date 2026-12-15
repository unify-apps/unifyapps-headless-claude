# scope

**Job.** Name the one thing the ask is about and give it to that thing's own scope loop, as the run's one piece in
`R/scope.json`, or hand the run to that loop. The router is
`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" target`; it names the loop, never you.

## Do

1. **Read** `R/intake/brief.md`, then the kind table in [which loop](../../../loop-kit/rules/which-loop.md).
2. **Ask the router.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" target "<the thing, in the brief's words>" --verb scope --kind <kind> --json`,
   with `<kind>` one of that table's names; for an app add `--app "<name>"`, or `--new --platform web|mobile` for
   a new one, and `--whole` when the person said the whole app. It answers `target` (`web-app`, `code-app`,
   `native-app`, `ai-agent`, `automation`, `design` or `unknown`), the entity when one is cached (`id`, `name`,
   `existing`), and `command`.
3. **Read the answer.**
   - `command` is `app-scope-loop`, `native-scope-loop`, `feature-prd-loop`, `ai-agent-scope-loop` or
     `automation-scope-loop`: the run's piece. Go to step 4.
   - `command` is a loop in the table of [hand-off](scope-handoff.md): the run is handed to it.
   - `command` is empty, with a `reason`: read [hand-off](scope-handoff.md), with `chat`.
   - `target: design`: the frames belong to the app the brief names, else the one app in `R/solution.json`;
     run the router again with that app. With neither, read [what is this for](scope-unknown.md).
   - `target: unknown`: read [what is this for](scope-unknown.md).
   - A `check` line: run the router again with the kind it names, or keep it when you are sure.
4. **Write the piece** into `R/scope.json`, as one object:
   `{ "frontDoor": "scope-loop", "pieces": { "p1": { "loop": "<command>", "name": "<the thing's name>", "target": "<target>", "way": "<way>", "dependsOn": [] } } }`.
   - `target`: `"<kind>:<name or id>"` for one that exists (`app`, `ai-agent`, `automation`), else `"new:<kind>"`.
     One feature of an app that exists is always `"app:<name or id>"`.
   - A new AI agent adds `"tools": []`: its PRD names the tools, and each one is a ticket.
   - Then `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --calls`: the piece's ways and any step that takes a call. Set `way` to how the
     ask came in; give each `call` step `{ "run": true|false, "why": "<reason from the brief, applying its rule>" }`.
   - No `"checks"` and no `"approval"`: a scope piece has no check step, and it always asks its own plan approval.
5. **Check it.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"`. Fix every `problem scope:` line it prints, then run it again until there is none.
6. **Say it** in one line, `<name> [<id>]: <target> → ua:<loop>`, then go on to the piece in this turn.

## Done when

`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"` prints no problem and one line for `p1`, or `R/handoff.json` names the loop that took the run.

## If it fails

- `no <kind> <name> in this solution's cache`: read the target again from `R/solution.json`; a thing that is
  truly missing is `new:<kind>`, or a question to the person.
- `<n> <kind>s are named <name>`: name it by id.
- `p1: feature-prd-loop makes no new app; a new one starts with its scope loop`: run the router again with `--new`.

## Know this

- A scope run has one piece: the PRD of one app, one AI agent, or one set of automations. An app's plan already
  holds its objects, automations and AI agents, each a ticket of its own.
- One feature of an app that exists is `feature-prd-loop`; the whole app, or a large extension, is the app's
  scope loop (`--whole`).
- When you had to ask what the ask was about, or a ticket named nothing, add
  `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals add --run "R" --key router-miss --stage route --reason "<what was missing>"`.

## Do not

- Do not pick a loop's name yourself, plan anything, or write anything on the tenant.
- Do not add a second piece for something the plan already names: it becomes a ticket.
