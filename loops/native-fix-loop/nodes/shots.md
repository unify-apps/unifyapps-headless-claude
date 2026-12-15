# shots

## Job

One BEFORE | AFTER sheet per fixed issue that shows on a page, so the person sees what was fixed: the page and
state on top, the page before on the left and after on the right, each with its draft version, at the width it
was seen at.

## Do

1. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" shots list --run "R/<piece>"`: every shot and its sides. A shot
   with a `before` and no `after` whose issue was verified: queue one `capture --side after` for its page as
   [retest](retest.md) step 1 queues a retest, and wait for it.
2. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" shots compose --run "R/<piece>" --goal fix`: one sheet per
   verified fix in `R/<piece>/shots/sheets/before-after-<issue id>.png`.
3. Write the proof `R/<piece>/proofs/shots.json`: each sheet's path, and each fixed issue with no sheet and why.

## Done when

```json
{ "sheets": ["R/p1/shots/sheets/before-after-RP1-01.png"], "noSheet": [{ "issue": "TR1-04", "why": "its before capture failed" }] }
```

## If it fails

- `shots compose` names a shot with one side: step 1 for it, or name it under `noSheet` with why.
- No fixed issue shows on a page (every one was an automation's run): write
  `{ "skipped": true, "why": "no fixed issue of this piece shows on a page" }`.

## Know this

- An after side comes from the retest that verified the issue, in the same state as the before. Step 1's
  capture fills in only an after side that retest did not keep.
- The sheets are opened for the person when the run ends: finish names their paths.

## Do not

- Take a before shot now: the page no longer shows the issue.
