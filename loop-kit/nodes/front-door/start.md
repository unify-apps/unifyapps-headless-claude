# start

**Job.** Open the run folder `R`, pass the start check, and keep the copy of the solution's cache that every step
of the run checks against. `<goal>` and `<front door>` below are the goal and the loop name your front door's
SKILL.md names (`build` and `build-loop` for `/ua:build-loop`).

## Do

1. **Not this command's ask.** When your front door's SKILL.md says the ask is not one it takes (for
   `build-loop`, a loop, skill, command or plugin of the coding agent), say so in one line as it says, then stop: no run folder,
   no `loops target`, no loop loaded.
2. **An unfinished run of the same ask.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" run resume --json`. When it lists an unfinished run whose
   `scope.json` names your front door (`"frontDoor"`; none named is a `build-loop` run) and whose scope is this ask, that folder is `R`: run `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"` and go on from what it
   names. Skip the rest of this step.
3. **The run folder.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" run start --goal <goal> --platform WEB --scope "<the ask, as the person wrote it>" --json`. Its `dir` is
   `R`. Steps 4, 5 and 6 need only `R`: run their three commands together in one message, then read the answers
   (when step 5 calls for a refresh, run it and make the copy of step 6 again).
4. **The start check.**
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/adapters/claude-code/preflight/start-check.mjs" run --loop <front door> --run "R"`.
   It prints one line. `START ok` or `START ok, with: <warning> → <step>`: go on (say the warning in one line).
   `START pending: …` or `START stop: <what> → <step>`: do the step it names, then run the check again. The
   builders, browsers and devices of this run are held until it answers `START ok`.
5. **The solution.** `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" solution context --json`. When its sync failed, is older than 30 minutes, or is
   still running (not on a `test` run, which reads the cache as it is), run `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" solution refresh --json` first.
6. **The copy.** `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" entity context solution --json > "R/solution.json"`. Read its `cache.status`: it is `hit`.

## Done when

`R/board.json` says `platform: WEB`, the start check answered `START ok`, and `cache.status` in `R/solution.json` is `hit`.

## If it fails

- `run start` says the run already has a board: that folder is `R`; run `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"`.
- `entity context solution` answers anything but `hit`: run `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" solution refresh --json` once and copy again.
  Still not `hit`: say the real error in one line and stop. The scope step cannot check a single target without it.
- `AUTH_EXPIRED` and the other codes in the solution guide: do what the guide says,
  then this step again.

## Know this

- A front door run opens as WEB, so `start` refuses a run that is not WEB. A mobile app is still a piece of the run
  when its loop is a graph (`native-build-loop` for a build): that loop's device checks name `--platform mobile` on
  each request. A mobile loop that is not a graph yet takes the run by a hand-off and opens its own run.
- Every later step reads `R/solution.json`, never the live cache, so the whole run checks against the same copy.
  The steps command checks each scope target against it.
- A run handed to another loop (a deck, or a mobile app a hand-off takes) still opens `R` here: its handoff is written into it.

## Do not

- Do not call `loops target`, read a ticket or ask anything here: that is intake and scope.
- Do not refresh the cache in the middle of the run; a step that needs a fresh entity reads it live.
