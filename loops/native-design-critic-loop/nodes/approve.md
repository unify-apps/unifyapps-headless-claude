# approve

**Job.** A review changes no page, setting or automation of the app, so this piece saves no plan and asks nothing
here: only the test records the brief allowed are made. Record that, and
the answers the walk works under.

## Do

1. Read `R/<piece>/proofs/brief.json`: `coreActions`, the person's answer in the brief.
2. Say in one line what the walk may do: `Review of <app>: <whole app | flows <names> | page <name>>, core actions
   with test data <yes | no>. Only test records the brief allowed are made.`
3. Write the proof `R/<piece>/proofs/approve.json`.

## Done when

```json
{ "skipped": true, "why": "A review piece changes nothing, so it saves no plan", "coreActions": true }
```

## If it fails

- No `brief.json`: the brief step is not done. Run the steps command for this piece and do the step it names.

## Know this

- The brief's answers are the yes: the explorer acts with test data only as they say.
- This review files no ticket: the report is the next loop's input.

## Do not

- Do not save a plan, start a builder or ask "Start the review?": the brief already asked what it needs.
