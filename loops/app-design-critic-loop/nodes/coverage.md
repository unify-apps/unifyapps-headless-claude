# coverage

**Job.** Prove with a script that the walk covered what it should, before any finding is trusted, and send every
gap back to the explorer.

## Do

1. Read `RUN` from `R/<piece>/proofs/brief.json` (`run`) and the design width `<W>` from `RUN/brief.md`.
2. `node "${CLAUDE_PLUGIN_ROOT}/loops/app-design-critic-loop/scripts/coverage.mjs" check --run RUN --width <W>`.
   It reads the navigation map and every ledger and probe record, and answers complete, or lists what is missing:
   a page the navigation reaches with no folder and no "not walked" reason, a control untried without a reason, a
   surface opened but not probed, a page without its 375 capture, a page never opened directly by its URL, a page
   with no console and network count, or a pass with no record.
3. **Something missing:** dispatch the explorer again with its prompt in [agents](../references/agents.md) and the
   exact lines the check listed, then dispatch page critics for any page it finished or changed, then step 2 again.
   At most three rounds. The auth pass is already done and the person is signed in again: fill the prompt's slot as
   `Auth pass: no: done at sign-in-again`, and add to it "This round fixes only the lines listed. Skip the auth pass
   and do not sign out. Do not write RUN/auth.md or RUN/AUTH_SIGNIN_NEEDED this round, even though the auth pass
   is no: they already hold the result." Once it is sent, write `R/waiting.json` as the loop's rules say, before you end the turn.
4. After the third round, what is still missing goes into the report's coverage section as "not covered", and the
   summary says `coverage incomplete: <n> items`.
5. Write the proof `R/<piece>/proofs/coverage.json`.

## Done when

```json
{ "complete": true, "rounds": 1, "notCovered": [] }
```

`notCovered` holds each line the check still lists after the third round.

## If it fails

- The check crashes on a file it cannot read: send that page back to the explorer as a gap; it rewrites the file.

## Know this

- Nothing is trusted on a reading of the files by eye: only the check's answer counts.
- The explorer runs the same check on its own work before `EXPLORE_DONE`, so a first-round gap is rare.

## Do not

- Do not mark a gap covered yourself, or write a "not walked" reason the explorer did not give.
- Do not drive the browser from the main thread: the explorer does every round.
