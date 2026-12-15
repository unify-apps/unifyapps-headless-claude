# build

**Job.** A new app only: app-agent makes it empty through this piece's one-task plan, and the read-back proves it
exists as a MOBILE app.

## Do

1. Send the task and read its report as [builders](../../../loop-kit/nodes/front-door/builders.md) says:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release`, then its `send` line. The builder runs in the background; its report wakes
   you.
2. When the task is `done` in `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan get <plan> --json`, copy the app's id and the builder's read-back
   line (the app overview, whose type is MOBILE) into `R/<piece>/settings.json` as `appId`.
3. `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" solution refresh --json`, then
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" platform <appId> --json`: it answers MOBILE.
4. Write the proof `R/<piece>/proofs/build.json`.

## Done when

```json
{ "planId": "e_…", "tasks": [{ "id": "t1", "status": "done" }], "app": { "id": "leave-app", "platform": "MOBILE", "readBack": "get_app_overview: leave-app, MOBILE" } }
```

## If it fails

- The task ends `failed` after its two tries: ask the person once, with the builder's error in one line: change
  the task as the error says, or stop the run (`R/stop.json` as `{ "why": "p1: build: <the error>" }`).
- `loops platform` answers WEB: the wrong app was made; say so and stop. Never make a second app on your own.

## Know this

- A `Run plan finish` line is not this step's: the front door's finish finishes the plan once the gate passes.
- The app is empty: no screen, object or automation. T0 builds its foundation. No device is reached.

## Do not

- Do not create the app yourself, or add a page.
- Do not write the read-back from memory: copy it from `plan get`.
