# approve

## Job

This piece saves no plan: a run writes no case, metric or agent. The money a run spends is asked on its own, at
`spend`. Ask here first only when the person asked to see the plans.

## Do

1. **When approval is on** (`"approval": true` in `R/scope.json`) and `R/approval.json` is not there yet: ask
   [the one question](../../../loop-kit/nodes/front-door/approve-asked.md) as its step 3 says, with this piece's line
   (`ai-agent-run-test-loop · <agent> · run <the experiment evaluation.json names, else the one picked next>, its
   spend asked next`). On **Start as shown**, write `R/approval.json` as `{ "yes": "<their answer, in their words>" }`;
   on **Keep for later**, write `R/stop.json` with their words.
2. Write the proof `R/<piece>/proofs/approve.json`.

## Done when

```json
{ "skipped": true, "why": "a test run piece saves no plan: it runs what Evaluation holds and writes no case, metric or agent" }
```

With approval on, add `"asked": true, "yes": "<their answer>"` from `R/approval.json`.

## If it fails

- The person answers **Change something**: change the brief or `R/scope.json` as they say, then ask again.

## Know this

- This yes never covers the spend: `spend` asks it every time, with the live count.

## Do not

- Do not ask unless the person asked to see the plans, and never ask twice.
