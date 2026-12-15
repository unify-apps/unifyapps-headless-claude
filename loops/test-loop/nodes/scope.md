# scope

**Job.** Name the mode and the one thing the ask tests, give it to the test loop the router names, and write
`R/scope.json` with `"frontDoor": "test-loop"`, the mode and the piece. A piece is one app or one AI agent tested in
one mode. The router is `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" target`.

## Do

1. **The mode.** Read `R/intake/brief.md`. The first word after the command is the mode: `discover`, `build` or `run`
   (`design` and `automate`, the older words, mean `discover` and `build`). Without one, read the ask: "write cases",
   "test cases", "review the cases" is `discover`; "automate", "automation testing", "test automation", "build the
   tests", "into Test Studio", "journeys" is `build`; "run", "execute", "report" is `run`. Still unclear: the mode is
   open. The modes chain: discover, then build, then run.
2. **The thing.** The app or agent the ask or the ticket names (by name, id or link); the router places the rest.
3. **Ask once.** When the mode is open, one AskUserQuestion with the three modes, in that order; when the ask holds
   no other words either, add "Which app?" to it (the cached apps and agents, at most four). Never guess.
4. **What it tests.** Run `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" target "<the ask, without the mode and its flags>" --verb test --mode <mode> --kind <kind> --json`,
   with `<kind>` one of the names in the kind table of [which loop](../../../loop-kit/rules/which-loop.md), and
   `--app` for an app as it says. It answers `target`, the entity when one is cached (`id`, `name`), and `command`,
   or a `reason`.
5. **Read the answer.**
   - `target: ticket`: name the app or agent the ticket is about from the brief's ticket file (not read yet: open
     [ticket sources](../../../loop-kit/rules/ticket-sources.md) § Read a ticket and follow its steps first,
     the description, every comment and every screenshot and recording in them). In `run` mode the
     router names `app-test-signoff-loop` for a web app's ticket. A mobile app or an AI agent has no signoff loop:
     run the router again with the app or agent (words that say mobile get that reason in place of the signoff
     loop). In every other mode, run the router again with the app or agent.
   - `target: unknown`, or `target: design`: the app or agent the ask names, found by name in `R/solution.json`'s
     `apps` and `agents` (no file yet: write it as [start](../../../loop-kit/nodes/front-door/start.md) step 6 says),
     else the solution's one app, else "Which app?" as step 3 says (unless asked). Run the router again with its kind.
     When you asked, or a ticket named nothing, add
     `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals add --run "R" --key router-miss --stage route --reason "<what was missing>"`.
   - No `command`, with a `reason`, or an ask about an automation, cached or not: read [hand-off](scope-handoff.md)
     at once. Never look an automation up on the tenant here: it has no test loop either way.
   - A `command` the hand-off table lists: read [hand-off](scope-handoff.md). Any other `command`: a piece.
6. **Write the piece** into `R/scope.json`:
   `{ "frontDoor": "test-loop", "mode": "<mode>", "pieces": { "p1": { "loop": "<command>", "name": "<its name>", "target": "<kind>:<name or id>", "way": "<way>", "dependsOn": [] } } }`.
   `<kind>` is `app` for a web, code or mobile app and `ai-agent` for an agent. Then run
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --calls`: it lists the piece's ways; set `way` to the one
   that fits the ask (`walk` when the ask says `--walk`), and give each `call` step
   `{ "run": true|false, "why": "<reason from the brief, applying its rule>" }`. Read no graph or how-to file.
   `"approval": true` at the top only when the person asked to see the plan before anything is built.
7. **Check it.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"`. Fix every `problem scope:` line, then run it again
   until there is none. A `no graph for loop <loop>` line: that loop has no steps yet, so read [hand-off](scope-handoff.md).
8. Say in one line which loop takes the piece, in which mode, and why. Then go on to the piece in this turn.

## Done when

`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"` prints no problem and one line for the piece, or `halted` after a hand-off.

## If it fails

- `no app <name> in this solution's cache`: read the target again from `R/solution.json`; a test runs on something
  that exists, so a thing that is missing is a question to the person.
- `makes no new app`: a test needs the app or agent to exist; ask which one.

## Know this

- `--walk` is for a web app or a Code Builder app. On a mobile app or an AI agent, say in one line "A walk is for
  web apps in Test Studio" and leave it out.
- `--heal` (run, web app) and `--fix` (run, AI agent) stay in the brief: the piece's run step reads them. Never ask.
- A `run` with a code app pull request link is `app-test-affected`: read [hand-off](scope-handoff.md).
- An AI agent's tests are an evaluation: its loops keep the words `design` and `automate`.

## Do not

- Do not pick a loop's name yourself (the router names it), or write anything on the tenant.
- Do not write, automate or run a test here: the piece's own steps do.
