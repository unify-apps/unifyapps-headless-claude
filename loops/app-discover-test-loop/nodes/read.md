# read

## Job

The app's design contract, `tests/<app slug>/design-contract.md`: the one place the person decides how this loop
runs on the app (the scope, add or restart, the case id prefix, the walk). Filled once, read by every later run,
so a second run asks nothing. Then everything the cases are written from: the PRD first, then what the app holds,
so every step names a real page and record, and a scenario already in Test Studio is reused, not written again.

## Do

1. **Read together.** Start every read below in one message; only what needs an earlier answer waits for it:
   - `tests/<app slug>/design-contract.md` when it exists, and the fields in
     [design contract](../references/design-contract.md);
   - `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd get <app slug> --part prd --json` into `R/<piece>/prd.json`;
   - `tests/<app slug>/design/cases.json` when it exists, and a document the brief links;
   - `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache app <appId> --json`, the
     [route map](../../../loop-kit/app/route-map/route-map.md) and the
     [test data](../../../loop-kit/app/test-data/test-data.md);
   - one ToolSearch, `select:mcp__plugin_ua_app-testing__fetch_test_cases`, then
     `mcp__plugin_ua_app-testing__fetch_test_cases` on the app once it is loaded.
2. **The contract.** Fill every field from its source, in order: the ask first, then the folder, then the file. A
   field that stays empty takes its default. Ask only the fields still empty that have no default, in one
   AskUserQuestion of at most four questions. Write the filled contract back to the same path, whole.
3. **The walk.** The contract's Walk field says `walk` (or the ask says `--walk`) and the piece's `way` in
   `R/scope.json` is `prd`: set it to `walk`. Walk says `none`, the ask has no `--walk`, and the way is `walk`: set it
   to `prd`. Then run `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --piece <piece>` once.
4. **The PRD.** Its `text` holds the requirements `R<n>` with their acceptance lines `A<n>.<m>`, the journeys,
   screens, data and rules; `version` is the version the cases are written from.
5. **The added input.** Flows, stories, a ticket or a document in the brief narrow the scope to part of the PRD or
   add a case it does not name. Read a linked document itself: a link alone is not its contents.
6. **The existing cases.** When `cases.json` exists and the contract says `add`: keep every id and mark each case
   new, changed or unchanged against it. `restart` moves the old file into the firing folder first.
7. **The app.** Its pages, paths and menu from `cache app`, the route map and the test data. **Test Studio**: the
   app's cases by name.
8. Write the proof `R/<piece>/proofs/read.json`.

## Done when

```json
{ "contract": "<full path of design-contract.md>", "asked": ["<field>"], "existing": "add | restart", "prefix": "OD", "walk": "none | walk",
  "prdVersion": 3, "requirements": 14, "existingCases": 22, "pages": 6, "testStudioCases": 9 }
```

## If it fails

- The folder is not linked to a solution: the Tenant and solution field has no source and no default. Say
  "Run `/ua:setup` first." and write `R/stop.json` with it.
- The app has no PRD: say "<app> has no PRD. Write it with `/ua:scope-loop <app>`, then run this again." and write
  `R/stop.json` as `{ "why": "<piece>: no PRD" }`.

## Know this

- The reviewer field is filled after the first review, never asked here.
- A field the folder already answers is never asked again.
- The loop never changes the PRD. The expected result of a case comes from the PRD, the ticket or the design, never
  from what the config does today.

## Do not

- Do not ask a field that has a source or a default, or ask in more than one question.
- Do not write anything to the app, its data or Test Studio.
