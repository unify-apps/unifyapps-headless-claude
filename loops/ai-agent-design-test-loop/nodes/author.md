# author

## Job

The conversations, one helper per journey group, merged into `cases.json` with every existing id kept, and checked
until the check says `ok`.

## Do

1. Split the journeys (`J<n>` in the PRD) into groups.
2. Send one helper per journey group with the Agent tool, all in one message, each with the app loop's
   [helper brief](../../app-discover-test-loop/references/helper-brief.md), read with the case shape below: treat
   each journey as a page, and give the helper the agent's cached configuration (`R/<piece>/agent.json`) in place
   of an app's page files. Its `{{REQUIREMENTS}}` is the whole PRD (`R/<piece>/prd.json`) and any added flows.
   Each writes one file, `tests/<agent slug>/design/pages/<group>.json`.
3. Merge the files into `tests/<agent slug>/design/cases.json`, keeping every existing id, then
   `node "${CLAUDE_PLUGIN_ROOT}/loops/app-discover-test-loop/scripts/cases.mjs" check --cases tests/<agent slug>/design/cases.json --json`
   until it says `ok`.
4. Write the proof `R/<piece>/proofs/author.json`.

## Done when

```json
{ "cases": 14, "new": 6, "changed": 1, "unchanged": 7, "check": "ok" }
```

## If it fails

- `check` names a case: fix the line it names and run it again, until `ok`.
- A tool that fails the same way twice and stops the run files at once, as [start](start.md) says (the hard stop).

## Know this

The case shape is the app loop's ([cases](../../app-discover-test-loop/references/cases.md)), read for an agent:

- `page`: the journey (`J<n>` from the PRD) or the capability the case exercises.
- `steps`: the conversation, one turn per step: `User: "<message>"`, and between turns what the agent must do:
  `Agent calls <tool> with <inputs>`, `Agent asks <question>`.
- `expected`: the agent's final answer or behaviour, exact where the PRD is exact (`Answers "<text>"`), else the
  check a judge applies (`Contains the order number and the delivery date`, `Refuses and offers the handoff`).
  "Answers helpfully" fails the check.
- `source`: the `R<n>` and `A<n>.<m>` ids, or `flow:`, `ticket:`, `live:`. `preconditions`: the records and the
  user the case needs.
- One happy-path conversation per journey, with the turns as steps; a separate case only for a named rule, a
  guardrail, a material risk (a wrong action, a leaked record) or a known wrong answer, named in `source`.

## Do not

- Do not write an expected answer from what the agent says today.
