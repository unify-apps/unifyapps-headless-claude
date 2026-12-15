# approve

## Job

This piece saves no plan: designing cases writes only the agent's tests folder, never the tenant. Ask first only
when the person asked to see the plans.

## Do

1. **When approval is on** (`"approval": true` in `R/scope.json`) and `R/approval.json` is not there yet: ask
   [the one question](../../../loop-kit/nodes/front-door/approve-asked.md) as its step 3 says, with this piece's line
   (`ai-agent-design-test-loop · <agent> · <approved> approved conversations into tests/<agent slug>/design/cases.md`).
   On **Start as shown**, write `R/approval.json` as `{ "yes": "<their answer, in their words>" }`; on
   **Keep for later**, write `R/stop.json` with their words.
2. Write the proof `R/<piece>/proofs/approve.json`.

## Done when

```json
{ "skipped": true, "why": "a design piece changes nothing on the tenant, so it saves no plan" }
```

With approval on, add `"asked": true, "yes": "<their answer>"` from `R/approval.json`.

## If it fails

- The person answers **Change something**: go back to `review` with their words.

## Know this

- This loop's approvals are the run settings and each review round; this step adds no question of its own.

## Do not

- Do not ask unless the person asked to see the plans, and never ask twice.
