# scope

**Job.** Name the thing each issue is about, give each thing to the loop that fixes it, and call every optional
step of each with a reason, in `R/scope.json`. A piece is one thing to fix with all its issues: every issue on one
app is one app piece, each automation and each AI agent a piece of its own. The router is
`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" target`.

## Do

1. **Read** `R/intake/brief.md`, then the kind table in [which loop](../../../loop-kit/rules/which-loop.md).
2. **A tracker project.** Ask the person for its open tickets: a list they paste, a CSV, or their own tracker
   tools when the session holds them, the to-do status first and by priority. Say the count. Open
   [ticket sources](../../../loop-kit/rules/ticket-sources.md) § Read a ticket and follow its steps for
   each one, its comments and files included, before naming what it is about. Never skip a ticket for having no
   words.
3. **Name each thing** the brief says is wrong: an app (or a page of one), an automation, an AI agent, an object.
   For each, run `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" target "<that thing, in the brief's words>" --verb fix --kind <kind> --json`,
   with `<kind>` one of that table's names, and `--app` for an app as the table says. It answers `target`, the
   entity when one is cached (`id`, `name`), and `command`.
4. **Read each answer.**
   - `command` is `app-fix-loop`, `native-fix-loop`, `automation-fix-loop`, `ai-agent-fix-loop` or `object-fix-loop`:
     a piece. Its `way` for an app: `reproduce` for one issue or a ticket, `find-issues` for a list, a board, an audit
     or nothing specific; for an object: `rows` for wrong or repeated values, `field` for a field that refuses them.
   - empty with a `reason` (a connection, a connector, an environment variable, a team or a role): that part is not
     this front door's. When the ask also has a piece above, the fixes go first: add
     `{ "loop": "chat", "ask": "<that part, in the person's words>", "why": "<the router's answer>" }`
     to `"later"` at the top of `R/scope.json`, and finish names it. When nothing in the ask is a piece, read
     [hand-off](../../../loop-kit/nodes/front-door/scope-handoff.md).
   - `target: unknown`: read [what is this about](../../../loop-kit/nodes/front-door/scope-unknown.md).
5. **Write each piece** into `R/scope.json` under `"pieces"` (`p1`, `p2`, …), with `"frontDoor": "repair-loop"` at the top:
   - `loop`: the command; `name`: the thing's name; `target`: `"<kind>:<name or id>"` (`app`, `automation`,
     `ai-agent`, `object`): a fix changes a thing that exists, never `new:`;
   - `tickets`: the ticket keys of its issues, when they came from tickets;
   - `dependsOn`: only a piece whose fix this piece's retest needs live (a page that runs the automation another
     piece fixes), with `"because": { "p2": "<what it runs>" }`; else `[]`.
   - Then run `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --calls`. Set each piece's `way`
     from the ways it lists; give each `call` step `{ "run": true|false, "why": "<reason from the brief, applying its rule>" }`.
   - `"checks": true` at the top only when the person asked for more checks than the retest.
   - `"approval": true` at the top when the person asked to see the plan first, or when the issues came from a
     list, a board or an audit: the person sees the fixes before they start.
6. **Check it.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"`. Fix every `problem scope:`
   line it prints, then run it again until there is none.
7. Say in one line per piece which loop takes it and why. Then go on to the pieces in this turn.

## Done when

`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"` prints no problem, and one line per piece.

## If it fails

- `no <kind> <name> in this solution's cache`: read the target again from `R/solution.json`; a thing that is truly
  not there cannot be fixed: ask the person which one they mean.
- `<n> <kind>s are named <name>`: name it by id.
- `p1 and p2 both change <thing>`: make them one piece with both issues.

## Know this

- A piece's own steps find the cause; its tasks step first tells a bug from what the
  thing was built to do. A cause in another layer (a page whose automation is at fault) is fixed on that piece's own
  plan, by the builder of that layer under [kinds](../../../loop-kit/nodes/fix/kinds.md): no new piece is added.
- A failed run names its automation, an evaluation run its AI agent: run the router with that name.
- When you had to ask what the ask was about, or a ticket named nothing, add
  `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals add --run "R" --key router-miss --stage route --reason "<what was missing>"`.

## Do not

- Do not pick a loop's name yourself (the router names it), or write anything on the tenant.
- Do not make a piece of a request for something new ("add analytics"): say in one line it is not a fix, and offer
  `/ua:build-loop` with the words.
