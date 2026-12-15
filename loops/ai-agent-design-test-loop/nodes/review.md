# review

## Job

The person reviews the conversations in one HTML page, and their decisions come back, round after round, until
every case is approved or rejected. Never decide for the reviewer.

## Do

1. `node "${CLAUDE_PLUGIN_ROOT}/loops/app-discover-test-loop/scripts/cases.mjs" review build --cases tests/<agent slug>/design/cases.json --out tests/<agent slug>/design/review.html --open --json`
   opens the page in the person's browser.
2. Tell the person, in one message: the counts by journey, why each extra case exists, and that the page's
   "Download decisions" button saves `review-decisions.json`, to be put in `tests/<agent slug>/design/`.
3. Wait: one AskUserQuestion, "Is the decisions file in place?": **The file is in place** · **Not yet**. On
   **Not yet**, wait the same way again.
4. `node "${CLAUDE_PLUGIN_ROOT}/loops/app-discover-test-loop/scripts/cases.mjs" review apply --cases tests/<agent slug>/design/cases.json --decisions tests/<agent slug>/design/review-decisions.json --json`.
5. Apply the notes, rebuild the page (step 1) and ask again (steps 2 and 3), until every case is approved or
   rejected.
6. Write the proof `R/<piece>/proofs/review.json`.

## Done when

```json
{ "rounds": 1, "approved": 12, "rejected": 2, "pending": 0 }
```

Every case is approved or rejected.

## If it fails

- The decisions file is not where the message said: name the exact folder, and wait the same way again.
- A tool that fails the same way twice and stops the run files at once, as [start](start.md) says (the hard stop).

## Know this

- A changed or new case needs a fresh decision; an unchanged approval carries forward.
- The wait is a question only so the turn never ends while the person reviews. Each review round is one of this
  loop's two approvals; the run settings are the other.

## Do not

- Do not decide for the reviewer, or delete a rejected case or its history.
