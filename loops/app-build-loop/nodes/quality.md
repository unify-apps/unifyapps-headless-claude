# quality

Runs only when the person asked for checks.

## Job

The quality of every page this piece built, judged twice: by its builder's config review, and by the page
review, a second agent that did not build it, on the shots of the page's last change. Blocking findings that
are still there are this step's issues, fixed inside this step.

## Do

1. `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan get <plan> --json`. For each page built:
   - its newest done `page-review`: `result.review`, the verdict and each finding with its severity, and the
     shots it judged (`result.design.shots` of the task it reviewed);
   - the builder's report on the page's task: app-verify's config review, without its Mobile only part, which
     the builder ran as its self-check (none on a code app).
2. A page that another check's fix round changed after its newest review: it needs a new review, as step 4
   says, before its verdict counts.
3. Per page whose newest review still says `fix`: one issue `<piece>:Q-<Page>` with `page` `<Page>`, owner
   `<piece>` (a finding on the app shell this run did not change: `app:<App>`), `what` one line per blocking
   finding, `rule · block id and name · what to write · still open`, `evidence` the review's task id.
4. **A fix round per page with an issue**, up to the `limit` line the steps command prints for quality, as [fix](fix.md) says: one `page-bind` (or a
   `page-layout` when only the look changes) with one body line per finding, and a new `page-review` on the
   page, its body the last review's, `dependsOn` the fix task and the page's last `page-review`. After the round,
   step 1 again for that page. Past that limit: [escalate](escalate.md).
5. Advisory findings (`polish`) go to `R/<piece>/advisory.md`, one line each; the summary names them.
6. Write the proof `R/<piece>/proofs/quality.json`.

## Done when

The proof holds `issues` (left open and answered by the person, or empty) and `pages`: one
`{ "id", "name", "task", "verdict", "blocking", "shots" }` per page built, `task` the plan id of its newest
page-review, `verdict` `pass` or `fix` as the review wrote it, `blocking` the number of its blocking findings,
`shots` the full path of each shot step 1 named.

## If it fails

- A page has no done review: the build step is not done. Go back to it. A page built with no job line (the piece
  was drafted with checks off) has no review: its builder's config review is its verdict.
- A review refused by `plan report` is not a result: the reviewer sends it again.

## Know this

- The plan runs each review right after its page's task, and a review that asks for fixes sends the page back to
  its builder once by itself. This step reads what is left after that.
- The issue is always `<piece>:Q-<Page>`, one per page, whatever a later review finds, so the rounds add up per
  page. Only blocking findings make it; advisory ones never cause a fix or a question.
- A fix task on a reviewed page takes the page's two shots, and the new review judges the newest ones.

## Do not

- Judge the page yourself from its shots: the review and the config review are the two opinions.
- Ask the person about an advisory finding.
