# start

## Job

This piece's own part of the start: the app's platform, and with checks on, a simulator pool that works, one
simulator signed in, and how many test runners the checks may start. The front door's start made `R` and read the
solution.

## Do

1. The app is the piece's `target` in `R/scope.json` (or the app of the page it names). A new app (`new:app`, or a
   page of an app this run makes) has nothing to read yet: it is a no-code MOBILE app; go to step 3.
2. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" platform <appId> --json`: `platform`. Not in the cache:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" solution refresh`, then once more.
   `MOBILE` with `kind: code`: a mobile code app, which this loop does not build. Write no proof. Tell the
   person in one line that the code app agent builds it when they ask for the change in chat, and stop.
   `WEB`: the scope gave a web app to this loop. Write no proof. Set the piece's `loop` to `app-build-loop` in
   `R/scope.json`, give the calls `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --calls` asks for,
   and run `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"` until it prints no problem.
3. With checks off (`R/scope.json` has no `"checks": true`), skip steps 4 to 6: nothing opens a simulator; the
   proof says `runners: 0`.
4. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" health --platform mobile --json`. A row with `needsMac`: say its
   line once; this laptop cannot run the checks: for each check step the scope chose,
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/adapters/claude-code/preflight/start-check.mjs" cannot-prove --run "R" --check <step> --reason "<the line>"`,
   and the proof says `runners: 0`. Any other missing row: ask once "Set up the simulators the checks use?" ·
   "Set up (Recommended)" · "Not now"; on yes load `ua:native-setup` and run it, then health again. On no, stop the
   run with `R/stop.json`: `{ "why": "<piece>: simulators: <what stopped it>" }`.
5. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signed-in --json`: the signed-in pool simulator. None: ask the
   person once to sign in on one simulator, as the device pool's `references/signed-in.md` says
   (`${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/references/signed-in.md`), then run the copy commands it prints.
6. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" capacity --platform mobile --json`: `pool` is how many test
   runners the checks may start, one per pool simulator.
7. The app's PRD, when `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd list` names one:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd get <app> --part prd` into `R/<piece>/prd.md`.
   The acceptance lines read it; nothing here changes it.
8. Write the proof `R/<piece>/proofs/start.json`.

## Done when

The proof holds `appId` (or `"new"`), `app`, `platform: "MOBILE"`, `runners` (a whole number) and `signedIn`:
the udid `signed-in` named, or `"checks off"`, `"new app"` or `"cannot prove here"`.

## If it fails

- `platform` names any other app type: say its line and stop the run with `R/stop.json`:
  `{ "why": "<piece>: platform: <what stopped it>" }`.
- `native-setup` fails on a row: say the row's line once and stop the same way.

## Know this

- The Preview app on a pool simulator runs the saved draft, so every check runs with nothing published.
- Nothing types or stores a password: the person signs in on the simulator, and the pool copies that state.
- A test runner is a background agent that holds one pool simulator; the check steps start them.

## Do not

- Run `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" run start`: the front door made `R`.
- Reserve a simulator here: each test runner reserves its own.
