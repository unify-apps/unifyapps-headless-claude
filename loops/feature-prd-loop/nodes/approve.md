# approve

**Job.** Nothing to approve. A feature PRD piece writes only a document in the working folder: it saves no plan
and asks no yes. This step writes its skipped proof, so the front door's run can go on to finish.

## Do

1. Check that `R/<piece>/proofs/review.json` is there: the document is written and reviewed.
2. Write the proof `R/<piece>/proofs/approve.json`.

## Done when

```json
{ "skipped": true, "why": "a feature PRD writes only a document, so it saves no plan and asks no yes; the person types /ua:plan when ready" }
```

## If it fails

- No review proof: the steps command names review as next; do it first.

## Know this

- `/ua:plan` is a separate command the person types, by hand, when they are ready. A PRD is not a task graph.

## Do not

- Do not ask the person anything, save a plan, or write `R/<piece>/tasks.json` or `R/<piece>/plan.json`.
