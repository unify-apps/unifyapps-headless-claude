# reproduce

## Job

Each issue shown on the object as it is now, before anything is touched: the wrong, missing or repeated rows
counted and their keys saved, or the field, type, picklist or required flag that refuses the value shown refusing
it. And who wrote the values, so the tasks step can tell whose fault it is.

## Do

1. **The issues**, numbered `1`, `2`, … from `R/intake/brief.md` and the piece's `tickets` in `R/scope.json`, each in
   `R/<piece>/issues/<n>/`: which values are wrong and what they should be, in the person's words.
2. **Rows** (the `rows` way): write the wrong values as a filter, one `<field>=<value>` per condition (`<field>=` for
   a field with no value), and count them:
   `node "${CLAUDE_PLUGIN_ROOT}/loops/object-build-loop/scripts/object-loop.mjs" count --object <id> --run "R/<piece>" --expect 0 --where <field>=<value> --json`.
   A count above 0 shows the issue. Read their keys with `mcp__plugin_ua_object__get_records` (the same filter, 200
   a call) into `R/<piece>/issues/<n>/rows.json`. Repeated rows: the field that should be unique, and the keys that
   repeat.
3. **A field** (the `field` way): `mcp__plugin_ua_object__get_objects` for the field, its type, its picklist and its
   required flag, and one `mcp__plugin_ua_object__apply_record_edits` with `"dryRun": true` saving the value that
   was lost or refused: its refusal shows the issue.
4. **Who wrote them.** `node "${CLAUDE_PLUGIN_ROOT}/loops/object-build-loop/scripts/object-loop.mjs" dependents --object <id> --run "R/<piece>" --json`
   lists every automation, page and code app that writes the object. Against the wrong rows' own created and
   updated fields and times, name the writer whose writes match, or none (a one-off load, an import, a hand edit).
5. **Not reproduced** (a count of 0, a save that passes): change the filter or the value to what differs, once.
   Still not shown: one AskUserQuestion, "I could not find <the issue> on <object>: what differs?", with
   **Try what I say** and **Park it**. Try what I say: step 2 or 3 once more as they say; still not shown, park it.
6. **The cause**, one line in `R/<piece>/issues/<n>/cause.md`, at the first layer that explains it: `field` (its
   type, picklist or required flag), `rows` (the values only, no writer still writing them), or `writer`
   (`automation:<id>` or `page:<id>`, with the rows that match its writes).
7. Write the proof `R/<piece>/proofs/reproduce.json`.

## Done when

```json
{ "found": [{ "id": "1", "count": 37, "rows": "R/p1/issues/1/rows.json", "layer": "writer", "writer": "automation:<workflowId>" },
  { "id": "2", "layer": "field", "field": "status", "refused": "picklist has no code shipped" }],
  "parked": [{ "id": "3", "why": "not found in 2 counts; the person said park it" }] }
```

## If it fails

- The count or a read times out on a big object: count by a narrower filter (a date range), and say so.

## Know this

- Every read here is read-only: the count, the records, the dry run and the dependents.
- An issue named by a link to one record is one row: its key is the issue's `rows.json`.

## Do not

- Write a row or a field, or delete anything.
- Read every row of a big object: count with the filter, and read keys only for the rows it found.
