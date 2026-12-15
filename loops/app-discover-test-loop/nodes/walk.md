# walk

## Job

On the walk way: a walk of the live app by the Test Studio discover loop, its proposed scenarios brought in as
walked cases beside the PRD ones.

## Do

1. Load `ua:app-test-discover-loop` with the Skill tool, with `for <app URL>`, and follow it to its last message:
   its own contract, its sign-in of the test users, its traversal and its coverage check.
2. `node "${CLAUDE_PLUGIN_ROOT}/loops/app-discover-test-loop/scripts/cases.mjs" import --cases tests/<app slug>/design/cases.json --scenarios tests/<app slug>/loops/<its firing id>/scenarios.json --json`:
   every scenario the walk proposed becomes a case with `source: walk:` and the inventory ids it checks. The line
   the walk checks is the expected result, the lines after it the cleanup.
3. Say the counts, the gone cases and the not-covered reasons, in one message, and go on.
4. Write the proof `R/<piece>/proofs/walk.json`.

## Done when

```json
{ "firing": "<the discover loop's firing id>", "imported": 18, "updated": 2, "gone": 1, "notCovered": 3 }
```

## If it fails

- A walk needs a published app. When `ua:app-test-discover-loop` stops for that, say so, write the proof as
  `{ "skipped": true, "why": "the app is not published, so it cannot be walked" }` and go on from the PRD.

## Know this

- A re-walk updates the case that checks the same ids as the same roles; a changed one goes back to pending, and a
  case the new walk no longer proposes is marked gone and goes back to pending. The walk's not-covered rows are
  kept in `cases.json` under `walks`.
- A walked case says what the app does: its expected result is what the walk saw. When it contradicts a PRD case,
  the review message names both, and the reviewer decides which stands.

## Do not

- Do not write anything to Test Studio: the walk only proposes. Do not change the app.
