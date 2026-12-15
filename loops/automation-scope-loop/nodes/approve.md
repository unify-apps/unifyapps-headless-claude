# approve

**Job.** The plan approval: show the tickets and get the person's yes before anything is filed. The PRD version
was approved at [prd](prd.md). An automation scope makes nothing on the tenant, so this piece saves no plan.

## Do

1. **One AskUserQuestion**, "File <n> tickets in <project>?": one line per ticket in build order
   (`T<n> · <title> · <requirements> · waits for <tickets>`), then the Later list and who the tickets are assigned
   to. Options: **File them** · **Change something** · **Keep for later**.
   - *File them:* go on.
   - *Change something:* ask for the words, change the PRD or `R/<piece>/tickets.json` as they say (a PRD change
     is one more round of [prd](prd.md)), then ask again.
   - *Keep for later:* write `R/stop.json` (`{ "why": "p1: the person kept the plan for later" }`). The approved PRD
     stays as it is, and nothing is filed.
2. Write the proof `R/<piece>/proofs/approve.json`.

## Done when

```json
{ "plan": null, "asked": true, "yes": "<their answer, in their words>", "prdVersion": 1, "why": "an automation scope makes nothing on the tenant, so it saves no plan" }
```

## If it fails

- The person changes the PRD here: one more round of [prd](prd.md), its approval included, then this question
  again.

## Know this

- This question is asked every time, whatever `R/scope.json` says about approval: nothing is filed before it.
- The yes covers the filing of these tickets only. A deploy, a delete or a connection is never part of it.

## Do not

- Do not save or start a plan, or send a builder.
- Do not ask the question twice: a proof here means the person already said yes.
