# settings

## Job

Everything the conversations are written from, read together: the PRD, the existing cases, the agent as it is, so a
case names real tools, and the datasets the agent already has, so a case already in a dataset is reused, not written
again. Then the settings of this design run: its scope, and whether to add to the existing cases or start again.

## Do

1. **Read, all in one message**, since no read waits on another:
   - **The PRD.** `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd get <agent> --part prd --json` into `R/<piece>/prd.json`.
   - **The existing cases.** `tests/<agent slug>/design/cases.json` when it exists (keep ids; mark new, changed,
     unchanged).
   - **The agent as it is.** `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache agent <agent> --json` into `R/<piece>/agent.json`: its
     tools, knowledge sets and guardrails, so a case names real tools.
   - **The dataset tools.** One ToolSearch,
     `select:mcp__plugin_ua_evaluation__list_datasets,mcp__plugin_ua_evaluation__list_dataset_items`.
2. **No PRD**: say "<agent> has no PRD. Write it with `/ua:scope-loop <agent>`, then run this again." and write
   `R/stop.json` as `{ "why": "<piece>: no PRD" }`. Journeys, a ticket or a document the person adds narrow or add.
3. **Its datasets.** `mcp__plugin_ua_evaluation__list_datasets` on the agent and
   `mcp__plugin_ua_evaluation__list_dataset_items` by name, so a case already in a dataset is reused, not written
   again.
4. **Settings**, one AskUserQuestion, at most four questions: the scope (the whole PRD or named journeys); add to
   `cases.json` or start again.
5. Write the proof `R/<piece>/proofs/settings.json`.

## Done when

```json
{ "prdVersion": 2, "journeys": 5, "existingCases": 12, "tools": 3, "datasetItems": 8,
  "scope": "the whole PRD | J2, J4", "existing": "add | restart", "asked": true }
```

## If it fails

- A tool that fails the same way twice and stops the run files at once, as [start](start.md) says (the hard stop).

## Know this

- Test what the agent should do, from the PRD; never what it answers today.
- The run settings are one of this loop's two approvals; each review round is the other.

## Do not

- Do not ask more than four questions, or more than one AskUserQuestion.
- Do not write to the agent or to Evaluation.
