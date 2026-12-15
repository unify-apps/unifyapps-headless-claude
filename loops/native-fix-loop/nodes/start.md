# start

## Job

This piece's own part of the start: the app's platform, the start check for this loop, the device health and pool,
a signed-in simulator and the device profile. The front door's start made `R` and read the solution.

## Do

1. The app is the piece's `target` in `R/scope.json` (or the app of the page it names).
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" platform <appId> --json`. Not in the cache:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" solution refresh`,
   then once more. `WEB`: a web app is fixed by the app fix loop. Set this piece's `loop` to `app-fix-loop` in
   `R/scope.json`, write no proof, and run
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --piece <piece>` again: its steps are now the
   app fix loop's.
2. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/adapters/claude-code/preflight/start-check.mjs" run --loop native-fix-loop --run "R/<piece>" --json`.
   Go on at `START ok`; at `START stop: <what> → <step>`, do the step it names, then run it again.
3. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" health --platform mobile --json`. A row with `needsMac`: say its
   line once and stop the run with `R/stop.json`. Any other missing row: offer the setup in one question, and on a
   yes load `ua:native-setup` and run it, then go on. Keep its `capacity` (agents and the pool).
4. Signed in: `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signed-in --json` names the signed-in pool
   simulator. None: ask the person once to sign in on one simulator, then clone it to the others as
   [signed in](../../../loop-kit/device/pool/references/signed-in.md) says.
5. The device profile (`profile.json`: the endpoint, the bundle id, the test user, the sign-in flow) and whether
   the platform job may run: a www checkout (`WWW_DIR`) and the `dev` profile.
6. The app's PRD, when `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd list`
   names one: `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd get <app> --part prd`
   into `R/<piece>/prd.md`. The tasks step reads it to tell a bug from what the app was built to do; the fix loop
   never changes the PRD.
7. Write the proof `R/<piece>/proofs/start.json`.

## Done when

The proof holds `appId`, `app`, `platform: "MOBILE"`, `startCheck`, `devices` (the pool's count), `signedIn` (the
simulator's udid), `profile` and `platformJob` (`true` only with a www checkout and the `dev` profile).

## If it fails

- The pool has no free simulator: the device steps wait in the queue; nothing else stops.
- The signed-in simulator lost its sign-in: ask the person once to sign in again, then clone.

## Know this

- `R/<piece>/` is this piece's run folder for every `loops` command of its steps (`--run "R/<piece>"`): its issue
  logs, queue results, shots and sweeps live there. The undo log is the run's: every
  `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/run/data-undo.mjs"` call takes `--run "R"`, never `R/<piece>`, so the
  finish's cleanup offer finds every seed record.
- The device is a pool simulator with the UnifyApps Preview app, driven through argent; the drafts are what it
  shows. Mobile steps need a simulator on this Mac.

## Do not

- Run `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" run start`: the front door made `R`.
- Type or store a password: the person signs in on the simulator.
