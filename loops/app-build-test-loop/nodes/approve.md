# approve

## Job

This piece saves no plan. The Test Studio create loop is what writes to Test Studio, and its own kickoff contract
is the yes for that. Ask first only when the person asked to see the plans.

## Do

1. **When approval is on** (`"approval": true` in `R/scope.json`) and `R/approval.json` is not there yet: ask
   [the one question](../../../loop-kit/nodes/front-door/approve-asked.md) as its step 3 says, with this piece's line
   (`app-build-test-loop · <app> · <n> approved cases into Test Studio through the create loop`), and the cases left
   out. On **Start as shown**, write `R/approval.json` as
   `{ "yes": "<their answer, in their words>" }`; on **Keep for later**, write `R/stop.json` with their words.
2. Write the proof `R/<piece>/proofs/approve.json`.

## Done when

```json
{ "skipped": true, "why": "a test build saves no plan: the create loop asks its own contract before it writes to Test Studio" }
```

With approval on, add `"asked": true, "yes": "<their answer>"` from `R/approval.json`.

## If it fails

- The person answers **Change something**: change the brief or `R/scope.json` as they say, then ask again.

## Know this

- No builder is sent and no plan is proposed: `steps --release` has nothing to send for this piece.

## Do not

- Do not ask the one question unless the person asked to see the plans, and never ask it twice.
