# scope

**Job.** Split the brief into pieces, one per loop's job, give each to the loop that builds that kind of thing, and
call every optional step of each with a reason, in `R/scope.json`. A piece is everything one loop builds together:
all the objects of the ask's data model are one object piece (Order links to Customer: one piece; a second model
of new objects says why on its piece, `"separate": "<why>"`), all the pages of one app one app piece, each
automation and each AI agent a piece of its own. The router is `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" target`.

## Do

1. **Read** `R/intake/brief.md`, then the kind table in
   [which loop](../../../loop-kit/rules/which-loop.md).
2. **Name each thing** the goal needs built or changed: a page or an app, an automation, an object (fields, rows or
   a move), an AI agent. For each, run `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" target "<that thing, in the brief's words>" --verb build --kind <kind> --json`,
   with `<kind>` one of that table's names, never a word from the ask (a deck or a video is `content`), and `--app`
   for an app as the table says. It answers `target`, the entity when one is cached (`id`, `name`), and `command`.
3. **Read each answer.**
   - `command` is `app-build-loop`, `native-build-loop`, `automation-build-loop`, `object-build-loop` or
     `ai-agent-build-loop`: a piece. A mobile app is a piece like a web app: its objects, automations and AI agents
     are pieces of their own.
     An AI agent that does not exist yet is a piece too, `new:ai-agent`, alone or beside others.
   - `command` is empty with a `reason`: the run is handed off. Read
     [hand-off](../../../loop-kit/nodes/front-door/scope-handoff.md).
   - `target: unknown`: read [what is this for](../../../loop-kit/nodes/front-door/scope-unknown.md).
   - A `check` line: run the router again with the kind it names, or keep it when you are sure.
4. **Write each piece** into `R/scope.json` under `"pieces"` (`p1`, `p2`, … in build order):
   - `loop`: the command; `name`: the thing's name; `target`: `"<kind>:<name or id>"` when the piece changes one
     that exists, even beside new ones, else `"new:<kind>"` (`app`, `page`, `object`, `automation`, `ai-agent`);
   - `dependsOn`: only the pieces whose work this piece's tasks read or call, never an order for its own sake. An
     app waits for the objects its pages read, and for an automation only when a page runs it; an automation for
     the objects it reads or writes. Whole pieces: `["p1"]`. A wait on an automation or AI agent piece says what
     is read or called: `"because": { "p2": "<what>" }`.
   - A new AI agent: each automation its tools call that is new or changes is its own automation piece now, in
     its `dependsOn`, listed in `"tools": ["p2"]` (`"automation:<name or id>"` for one that exists, `[]` for none).
   - Then run `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --calls`: each piece's ways, the steps a fact decides (`decided`: no call), and each
     other optional step with its `rule:`. Set `way` to how the ask came in; give each `call` step
     `{ "run": true|false, "why": "<reason from the brief, applying its rule>" }`. Read no graph or how-to file.
   - `"frontDoor": "build-loop"` at the top, so every shared step of the run follows this front door.
   - `"checks": true` at the top only when the person asked to check, test or verify the work; else no check runs.
   - `"approval": true` at the top only when the person asked to see the plan before it is built ("show me the
     plan first"); else each piece's approve saves its plan without a question.
5. **Check it.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"`. Fix every `problem scope:` line it prints, then run it again until there is none.
6. Say in one line per piece which loop takes it, why, and what it waits for. Then go on to the pieces in this turn.

## Done when

`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"` prints no problem, and one line per piece.

## If it fails

- `no <kind> <name> in this solution's cache`: the brief names something the solution does not hold. Read the
  target again from `R/solution.json`; a thing that is truly missing is `new:<kind>`, or a question to the person.
- `<n> <kind>s are named <name>`: name it by id.
- `the pieces depend on each other in a circle`: one of them does not need the other first; take that wait out.

## Know this

- Each piece saves its plan as soon as its tasks are written; its builder tasks wait for the pieces it depends on.
- A design, prototype, reference-site or page link goes to the app piece as its design (`way: design`).
- A page that shows an AI agent (a chat page) depends on the agent's piece. A tool's automation found missing
  later is a question to the person, never a piece added on your own.
- When you had to ask what the ask was about, or a ticket named nothing, add
  `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals add --run "R" --key router-miss --stage route --reason "<what was missing>"`.

## Do not

- Do not pick a loop's name yourself (the router names it), or write anything on the tenant.
- Do not skip a required step, call a `decided` one, or leave a `call` step without one; the steps command prints each.
