# retest

## Job

Every fixed issue seen right on a device on the saved draft: an issue with steps by replaying its flow, every other
one by the check that found it; every page that shows a changed module or card retested too. Each keeps its after
shot. What still fails gets a retry, up to the limit the steps command prints.

## Do

1. **Queue.** For each page a task changed:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" cache-export <appId> <pageId> --run "R/<piece>"`. Then the fixed
   issues of each job, beside their tasks' read-back lines, into `R/<piece>/issues/fixed-<job>-<n>.md`, and
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" queue add --run "R/<piece>" --kind retest --issues R/<piece>/issues/fixed-<job>-<n>.md --page <pageId> --page-name "<Page>" --version draft --app <appId> --note "job <job> attempt <n>"`;
   the issues with steps the same with `--kind replay`, in a file of their own. A shared module or card: one
   `retest` per page `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" impact <appId> --module <id>` names. An issue
   with no screen (`device: run`) is proven by its automation task's after run: no request.
2. **Test runners.** Start as many as `limits.runners`, at most one per pool simulator, each a background
   `general-purpose` agent briefed as the [test-and-fix stage](../../../loop-kit/nodes/stages/test-and-fix.md)
   § Orchestrator side step 2 says, and per request
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" queue await <id> --wait 3600` in the
   background. A runner that ends while the queue has work is replaced.
3. **On each result**: the footer `verified a · still open b · regressed c · new d · not retested e`, its `Version
   proof:` line and its evidence read before judging (the stage § Orchestrator side, step 4, its Pass and Fail lines only: its attempts and job states are not this loop's). A request that failed
   for the device or the sign-in is requeued with
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" queue requeue <id>`: it is not a round.
4. **What still fails** (`still open`, `regressed`, `new` on a page this piece changed): a round as [retry](retry.md)
   says, then step 1 again for the issues it touched, up to the `limit` line
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --piece <piece>` prints. Past it, a blocked
   device, a renderer bug the platform job cannot take, or a cause another piece or session owns:
   [escalate](escalate.md).
5. Write the proof `R/<piece>/proofs/retest.json`.

## Done when

Every fixed issue is verified on a device, or has the person's answer:

```json
{ "retests": ["R/p1/issues/retest-page-leave-1.md"], "verified": ["RP1-01"], "issues": [], "answers": [],
  "version": "draft v43", "rounds": 1 }
```

## If it fails

- A bundle that changed during a request (D16): the runner restarts once and
  measures again; a retest across the change does not count.

## Know this

- A task of another kind on this piece's plan (an automation, an AI agent, an object) is proven by its builder's own
  test after, as [kinds](../../../loop-kit/nodes/fix/kinds.md) says; this step retests the issue where it showed.
- An intermittent issue (`Repeat: 5`) passes only when all five replays do.
- A replay that saves runs only as the test user on the issue's seed record, its undo entries written first; it
  confirms the record read-only when the issue is about saved data.

## Do not

- Judge a request from its footer alone, or pass one with no version proof.
- Change the steps file or an expected value to make a retest pass.
