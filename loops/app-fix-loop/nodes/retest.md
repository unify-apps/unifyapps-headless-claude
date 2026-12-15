# retest

## Job

Every fixed issue seen right in a browser on the saved draft, at 1440 and 375: an issue with steps by replaying
them, every other one by the check that found it; every page that shows a changed module, card or menu retested
too. Each keeps its after shot. What still fails gets a retry, up to the limit the steps command prints.

## Do

1. **Queue.** For each no-code page a task changed:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" cache-export <appId> <pageId> --run "R/<piece>"`. Then the fixed
   issues of each job, beside their tasks' read-back lines, into `R/<piece>/issues/fixed-<job>-<n>.md`, and
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" queue add --run "R/<piece>" --kind retest --issues R/<piece>/issues/fixed-<job>-<n>.md --page <pageId> --page-name "<Page>" --version draft --app <appId> --platform web --note "widths 1440,375; path <path>; group <g>; start <n>"`;
   the issues with steps the same with `--kind replay`, in a file of their own. A shared module, card or the menu:
   one `retest` per page `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" impact <appId> --module <id>` (or `--nav`)
   names. An issue with no screen (`device: run`) is proven by its automation task's after run: no request.
2. **Test runners.** Start `min(browsers, requests queued)`, each a background `general-purpose` agent briefed as
   the [test-and-fix stage](../../../loop-kit/nodes/stages/test-and-fix.md) § On a WEB app says, and per request
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" queue await <id> --wait 3600` in the
   background. A runner that ends while the queue has work is replaced.
3. **On each result**: the footer `verified a · still open b · regressed c · new d · not retested e`, and its
   evidence read before judging (the stage § Orchestrator side, step 4, its Pass and Fail lines only: its attempts and job states are not this loop's). A request that failed for the browser or
   the sign-in is requeued with `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" queue requeue <id>`:
   it is not a round.
4. **What still fails** (`still open`, `regressed`, `new` on a page this piece changed): a round as [retry](retry.md)
   says, then step 1 again for the issues it touched, up to the `limit` line
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --piece <piece>` prints. Past it, a renderer
   bug, or a cause another piece or session owns: [escalate](escalate.md).
5. Write the proof `R/<piece>/proofs/retest.json`.

## Done when

Every fixed issue is verified at both widths, or has the person's answer:

```json
{ "retests": ["R/p1/issues/retest-page-orders-1.md"], "verified": ["RP1-01"], "issues": [], "answers": [],
  "widths": [1440, 375], "rounds": 1 }
```

## If it fails

- A sign-in that ran out stops every runner: the person signs in through `/ua:setup`'s sign-in step, then requeue.
- A width the preview does not offer: the request is done with "not checked at <width>"; say it in the proof.

## Know this

- A task of another kind on this piece's plan (an automation, an AI agent, an object) is proven by its builder's own
  test after, as [kinds](../../../loop-kit/nodes/fix/kinds.md) says; this step retests the issue where it showed.
- A fix of an issue seen at 375 only keeps the 1440 match: its retest covers both widths.
- A replay that saves runs only on the issue's seed record, its undo entries written first; it confirms the record
  read-only when the issue is about saved data.

## Do not

- Judge a request from its footer alone, or pass one with no version proof.
- Change the steps file or an expected value to make a retest pass.
