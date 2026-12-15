# reproduce

## Job

The issue the person described, seen again before anything is touched: their words as steps, run on a reserved test
device on the page's draft until it shows, recorded as a flow when the steps are fixed, the cause found layer by
layer with the cheapest read first, and one issue written with its cause, its owner and its steps as its test.

## Do

1. **The page and controls**, from the cache, with `N` for
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs"`, written out in
   full in every call: `N cache paths <appId>`, `N cache blocks <pageId> --app-id <appId> --match <part of a name>`,
   and the [route map](../../../loop-kit/app/route-map/route-map.md) for the route. Nothing on any screen matches and
   the words name something that happens with no screen (an email, a schedule, a sync): read
   [no screen](reproduce-no-screen.md). Else nothing matches: the repro question first (step 4).
2. **The steps file** `R/<piece>/repro/<issue id>/steps.md`, id `RP1-01` on, in the shape the
   [reproduce stage](../../../loop-kit/nodes/stages/reproduce.md) § What it hands on gives: `Platform: MOBILE`, the
   page and its route, each control by display name, `b_…` id and label, `Signed in as:` the test user, `Writes:`,
   `Flow:`, `Expect:`, and `Data:` when the issue is about saved data. A step that saves runs only as the test user on
   a record of the run's own, its undo entry written first
   ([undo log](../../../loop-kit/app/test-data/references/undo-log.md)).
3. **Run it** on a device as the reproduce stage § 2 says: one background `general-purpose` agent per issue, which
   reserves its own simulator with
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" reserve --task "reproduce <issue id>" --wait 600`,
   follows the [device pool's protocol](../../../loop-kit/device/pool/references/protocol.md) steps 2–6, records the
   argent flow `repro-<issue id>`, writes `start.png`, `fail.png`, `describe.json` and `network.json` into the issue's
   folder, and releases the device on every exit path. `fail.png` goes in as the before shot:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" shots add --run "R/<piece>" --id <issue id> --side before --file R/<piece>/repro/<issue id>/fail.png --page <pageId> --page-name "<Page>" --issues <issue id> --state "after the steps" --title "<the Expect: line, in a few words>" --version "draft v<N>" --by reproduce`.
4. **Not reproduced**: a rendering issue first runs once more with a memory warning and a fresh layout
   ([device traps](../../../loop-kit/device/references/device-traps.md) D17). Then one AskUserQuestion, "I could not
   reproduce it: <what the device showed, with the version>.", with **Try different steps** · **Run the flow five
   times** · **Stop**. One failure in five is reproduced (`Repeat: 5`). Try different steps: step 2 with their
   steps, then step 3 once more. Run the flow five times: step 3 with `Repeat: 5`. Stop, or still not reproduced: the
   issue is `escalated`, `not reproduced`, with what was seen.
5. **The cause**, cheapest read first, stopping at the first layer whose evidence explains it, as the reproduce
   stage § 4 table says: `config`, `event`, `state`, `data source` (against `network.json`), `automation` (its runs,
   read-only), `agent`, `object` (its record, read-only), `access`, `platform`.
6. **The issue log** `R/<piece>/issues/reproduce-1.md`, one row per issue, as the stage § 5 says, its `steps` cell
   `flow:repro-<issue id> · steps:repro/<issue id>/steps.md`. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" issues lint R/<piece>/issues/reproduce-1.md`
   must pass. The stage then starts the fix at once: here the next step is
   [tasks](tasks.md), whatever it says.
7. Write the proof `R/<piece>/proofs/reproduce.json`.

## Done when

```json
{ "issues": "R/p1/issues/reproduce-1.md", "found": [{ "id": "RP1-01", "cause": "state", "owner": "page",
    "steps": "R/p1/repro/RP1-01/steps.md", "flow": "repro-RP1-01", "version": "draft v42" }], "escalated": [] }
```

## If it fails

- No simulator frees up in 10 minutes: the agent ends with "no simulator"; start it again when a reservation frees.
- A blocked device (it will not boot, sign in or launch): the device's recovery once, then the issue is `escalated`
  with what was seen.

## Know this

- Several issues in one ask: one reproduction each, side by side, each holding a device of its own, up to the
  pool's `capacity`.
- Every later fix of the issue is retested by replaying this flow and steps file.

## Do not

- Write anything on the tenant but a seed record's change the undo log holds first, or send a builder.
- Call it a cause without a read that shows it.
