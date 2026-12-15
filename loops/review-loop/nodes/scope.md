# scope

**Job.** Find the app the ask is about, give it to the critic loop that reviews that kind of app as a piece, and
write the run in `R/scope.json` with `"frontDoor": "review-loop"`. The router is
`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" target`; it names the loop, never you.

## Do

1. **Read** `R/intake/brief.md`, then the kind table in [which loop](../../../loop-kit/rules/which-loop.md).
2. **Ask the router.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" target "<the app, in the brief's words>" --verb review --kind <kind> --json`,
   with `<kind>` one of that table's names, and `--app` for an app as the table says. It answers `target`, the
   entity when one is cached (`id`, `name`), and `command`.
3. **Read the answer.**
   - `command` is a critic loop, `app-design-critic-loop` (a web app or a Code Builder app) or
     `native-design-critic-loop` (a mobile app): a piece.
   - `command` empty, with a `reason` (an AI agent, an automation): the thing has no critic. Read
     [hand-off](scope-handoff.md).
   - `target: unknown`: read [what is this for](scope-unknown.md).
   - A `check` line: run the router again with the kind it names, or keep it when you are sure.
4. **Write the piece** into `R/scope.json`, beside `"frontDoor": "review-loop"`, as `p1` (one piece per app named):
   - `loop`: the command; `name`: the app's name; `target`: `"app:<name or id>"` for an app this solution holds,
     `"url:<address>"` for a deployed web address it does not, `"bundle-id:<id>"` for a mobile app it does not;
   - `way`: `page` with `--page`, `flows` with `--flows`, else `whole`; `flags`: the flags as typed, word for word
     (`--width`, `--pages`, `--flows`, `--page`, `--nitpicks`, `--no-tickets`, `--experience-only`);
     `dependsOn`: `[]`.
   - Then run `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --calls`: each `call` step with its `rule:`. Give each
     `{ "run": true|false, "why": "<reason from the flags and the target, applying its rule>" }`. Read no graph or
     how-to file.
5. **Check it.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"`. Fix every `problem scope:` line
   it prints, then run it again until there is none.
6. Say in one line which loop takes the app and why. Then go on to the piece in this turn.

## Done when

`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"` prints no problem and one line per piece, or
`halted` after a hand-off.

## If it fails

- `no app <x> in this solution's cache`: a deployed address or a bundle id the solution does not hold is still a
  review: write it as `url:` or `bundle-id:`, as [what is this for](scope-unknown.md) says.
- `<n> apps are named <name>`: name it by id.

## Know this

- Each critic asks its own questions in its brief step; the front door asks only which app, when it must.
- `--experience-only` skips the config review, and `--no-tickets` the tickets: each is a call with that reason.
- When you had to ask what the ask was about, add
  `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals add --run "R" --key router-miss --stage route --reason "<what was missing>"`.

## Do not

- Do not pick a loop's name yourself (the router names it), or write anything on the tenant.
- Do not start a critic for an AI agent or an automation: each has its own review elsewhere.
- Do not skip a required step, or leave a `call` step without one; the steps command prints each.
