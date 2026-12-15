# refresh: the test runners

Read from every check step that queues a request (visual, touch-feedback, loading, data, acceptance, realtime,
shots). A request waits in the device queue until a test runner on a pool simulator takes it. This session
never holds a simulator, and never waits in the foreground.

1. **Queue** with `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" queue add --run "R" --platform mobile …` as the
   check step says, with the profile's device fields from `<solution>/.nebula/loops/profile.json`: `--endpoint`,
   `--bundle-id`, `--test-user`, `--sign-in-flow`, and `--version draft`.
2. **Start test runners** for the requests just queued: one background agent each,
   `Agent(subagent_type: "general-purpose", run_in_background: true, description: "runner <n>", prompt: <brief>)`,
   up to `runners` (the start proof) less this run's runners still at work. The brief names, written out in full:
   - the file to follow: `${CLAUDE_PLUGIN_ROOT}/loop-kit/nodes/stages/test-and-fix.md`, § Test runner side and the
     section of each kind it serves;
   - the run folder `R`, its index `n`, and the plugin folder;
   - the device profile (the four fields of step 1);
   - the queue: `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" queue take --platform mobile --json`,
     and the shots command `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" shots add`;
   - "Drive argent from Bash with `argent run <tool> --args '<json>'` on your reserved device only."
3. **Wait in the background.** Per request:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" queue await <id> --wait 3600`, as one Bash call
   with `run_in_background: true`. Its return wakes the session. Meanwhile go on with any step that needs no device.
4. **On a result**, read its footer, then the files it names, before judging. A request with a missing check or no
   `Version proof:` line is not a pass.
5. **A request that failed for the environment** (sign-in, the simulator, the Preview app, no second simulator in
   time): fix the cause, then `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" queue requeue <id>`.
   It is not a fix round.
6. **A test runner that ended** while the queue has work is replaced by a new one.

A sign-in that ran out on the simulator: ask the person to sign in again on the signed-in simulator, then
`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signed-in --json` and its copy commands, then requeue. Device traps
and their fixes are in `${CLAUDE_PLUGIN_ROOT}/loop-kit/device/references/device-traps.md`.
