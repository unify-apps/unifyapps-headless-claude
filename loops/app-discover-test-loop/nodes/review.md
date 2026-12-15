# review

## Job

The person reviews the cases in one HTML page, and their decisions come back, round after round, until every case
is approved or rejected, or they stop.

## Do

1. `node "${CLAUDE_PLUGIN_ROOT}/loops/app-discover-test-loop/scripts/cases.mjs" review build --cases tests/<app slug>/design/cases.json --out tests/<app slug>/loops/<firing id>/review.html --open --json`
   opens the page in the person's browser.
2. Tell the person, in one message: the counts by page and flow, how many cases came from the walk, why each extra
   negative or edge case exists, where coverage looks thin, each walked case that contradicts a PRD case, and that
   the page's "Download decisions" button saves `review-decisions.json`, to be put in
   `tests/<app slug>/loops/<firing id>/`.
3. Wait with one AskUserQuestion, "Is the decisions file in place?": **The file is in place** · **Stop the review**.
4. `node "${CLAUDE_PLUGIN_ROOT}/loops/app-discover-test-loop/scripts/cases.mjs" review apply --cases tests/<app slug>/design/cases.json --decisions tests/<app slug>/loops/<firing id>/review-decisions.json --json`
   writes the decisions and notes back. A case whose content changed since the page was built stays pending and is
   listed.
5. Apply the notes and the coverage feedback to the cases, rebuild the page (step 1) and ask again (steps 2 and 3),
   until every case is approved or rejected.
6. Write the proof `R/<piece>/proofs/review.json`.

## Done when

```json
{ "rounds": 2, "approved": 27, "rejected": 4, "pending": 0, "stopped": false, "reviewer": "<the name on the page>" }
```

## If it fails

- The person stops the review: write the proof with `"stopped": true` and what is still pending, and go on. The
  finish renders the cases approved so far and names the pending ones.

## Know this

- A changed or new case needs a fresh decision; an unchanged approval carries forward.
- The wait is a question only so the turn does not end while the person reviews; it asks nothing else.
- The reviewer's name typed on the page goes into the contract's Reviewer field after the first review.

## Do not

- Do not decide for the reviewer, or show the cases as a chat table in place of the page.
- Do not delete a rejected case or its history.
