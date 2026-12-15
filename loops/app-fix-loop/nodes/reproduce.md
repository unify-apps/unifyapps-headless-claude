# reproduce

## Job

The issue the person described, seen again before anything is touched: their words as steps, run in a browser of
this piece's own on the page's draft until it shows, the cause found layer by layer with the cheapest read first,
and one issue written with its cause, its owner and its steps file as its test.

## Do

1. **The page and controls**, from the cache, with `N` for
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs"`, written out in
   full in every call: `N cache paths <appId>`, `N cache blocks <pageId> --app-id <appId> --match <part of a name>`,
   and the [route map](../../../loop-kit/app/route-map/route-map.md) for the route. Nothing on any screen matches and the
   words name something that happens with no screen (an email, a schedule, a sync): read
   [no screen](reproduce-no-screen.md). Else nothing matches: the repro question first (step 4).
2. **The steps file** `R/<piece>/repro/<issue id>/steps.md`, id `RP1-01` on, in the shape the
   [reproduce stage](../../../loop-kit/nodes/stages/reproduce.md) § What it hands on gives: `Platform: WEB (width
   <the width they saw, 1440 when they did not say; 375 for the phone view>)`, the page and preview path, each
   control by display name, `b_…` id and label, `Signed in as:` the person, `Writes:`, `Expect:`, and `Data:` when
   the issue is about saved data. A step that saves runs only on a `ZZ_LOOP_fix_` record of the run's own, its
   undo entry written first ([undo log](../../../loop-kit/app/test-data/references/undo-log.md)).
3. **Run it** in `R/<piece>/runners/web-repro-1/browser/` as the reproduce stage § On a WEB app says: open the
   preview at the width, each step from a fresh snapshot, then `snapshot.txt`, `calls.json` and `fail.png` in the
   issue's folder, and the browser closed. `fail.png` goes in as the before shot:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" shots add --run "R/<piece>" --id <issue id> --side before --file R/<piece>/repro/<issue id>/fail.png --page <pageId> --page-name "<Page>" --issues <issue id> --state "after the steps" --title "<the Expect: line, in a few words>" --version "draft (preview route)" --by reproduce`.
4. **Not reproduced**: one AskUserQuestion, "I could not reproduce it: <what the browser showed>.", with **Try
   different steps** · **Run them five times** · **Stop**. One failure in five is reproduced (`Repeat: 5`). Try
   different steps: step 2 with their steps, then step 3 once more. Run them five times: step 3 with `Repeat: 5`.
   Stop, or still not reproduced: the issue is written `escalated`, `not reproduced`, with what was seen.
5. **The cause**, cheapest read first, stopping at the first layer whose evidence explains it, as the reproduce
   stage § 4 table says: `config`, `event`, `state`, `data source` (against `calls.json`), `automation` (its runs,
   read-only), `agent`, `object` (its record, read-only), `access`, `platform` (a handoff note, never a code
   change). On a code app the cause is a file and a line of the app's source.
6. **The issue log** `R/<piece>/issues/reproduce-1.md`, one row per issue, as the stage § 5 says, its `steps`
   cell `steps:repro/<issue id>/steps.md`. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" issues lint R/<piece>/issues/reproduce-1.md`
   must pass. The stage then starts the fix at once: here the next step is
   [tasks](tasks.md), whatever it says.
7. Write the proof `R/<piece>/proofs/reproduce.json`.

## Done when

```json
{ "issues": "R/p1/issues/reproduce-1.md", "found": [{ "id": "RP1-01", "cause": "event", "owner": "page",
    "steps": "R/p1/repro/RP1-01/steps.md", "version": "draft (preview route)" }], "escalated": [] }
```

## If it fails

- The browser will not open the page (signed out, exit 5): load `ua:setup`'s sign-in step, then run it again.
- A step that writes and no seed record to write on: the issue is `escalated` with "needs a step that writes".

## Know this

- Several issues in one ask: one reproduction each, side by side, each in a browser folder of its own
  (`web-repro-<n>`), up to `browsers` from the start proof.
- Every later fix of the issue is retested by replaying this steps file, so name controls by label and block,
  never by a snapshot ref.

## Do not

- Write anything on the tenant but a seed record's change the undo log holds first, or send a builder.
- Call it a cause without a read that shows it.
