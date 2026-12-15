# author

## Job

The PRD-cited cases, written by one helper per group of pages, merged into `cases.json` with every existing id
kept, and checked until the check passes.

## Do

1. Split the pages into groups and dispatch one helper per group with the
   [helper brief](../references/helper-brief.md), its fields filled (the full path of
   [the case rules](../references/cases.md), the contract's id prefix, the pages), each writing one JSON file under
   `tests/<app slug>/loops/<firing id>/pages/`. A helper sees the walked cases as existing cases and does not write
   them again.
2. Merge the files into `tests/<app slug>/design/cases.json`, keeping existing ids.
3. `node "${CLAUDE_PLUGIN_ROOT}/loops/app-discover-test-loop/scripts/cases.mjs" check --cases tests/<app slug>/design/cases.json --json`.
   Up to two rounds of fixes.
4. Write the proof `R/<piece>/proofs/author.json`.

## Done when

```json
{ "cases": 31, "new": 9, "changed": 2, "unchanged": 20, "walked": 18, "dropped": [{ "id": "OD-031", "why": "<the check's line>" }] }
```

`check` passes on `cases.json`.

## If it fails

- A case still fails `check` after two rounds of fixes: drop it and list it with its reason.

## Know this

- **Flows, not controls.** One end-to-end case per required flow, with the navigation and field entry as its
  steps. A separate negative or edge case only for a named acceptance rule, a material risk (permissions, money,
  data loss, duplicate submission) or a known bug, named in `source`.
- **Every case cites its source**: the `R<n>` and `A<n>.<m>` ids it proves, or the flow, ticket, live read or walk.
- **Desktop first.** Steps describe the app at its design width; a case about the layout at 375 CSS px says so in
  its title.
- **Counts, not caps.** Never trim required coverage to a number.

## Do not

- Do not write a case from what the config does today when the PRD says otherwise: the case says what should
  happen, and its run fails until the app does.
- Do not write a page's cases yourself: the helpers write every case, and this step merges and checks them.
