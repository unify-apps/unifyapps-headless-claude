# tasks

## Job

This piece's fix, as small as it can be: what the main session makes itself in `R/<piece>/direct.json`, and only
what needs a builder in `R/<piece>/tasks.json`, with its short spec.

First, each issue's verdict as [cause](../../../loop-kit/nodes/fix/cause.md) says (it reads only the run's files): an `as-designed` issue, or one that
waits on another piece's task (`waitsOn`), gets nothing here.

## Do

1. **The object itself** (`own`: a `field` or `rows` issue), as [kinds](../../../loop-kit/nodes/fix/kinds.md)
   § Object says, its users read from `R/<piece>/dependents.json`: a field, type or picklist change asks its one
   question first, unless the person named that exact change and no user would break; a row fix corrects the
   values by the keys in `R/<piece>/issues/<n>/rows.json`.
2. **Small or not.** One field, one picklist value, or rows that take under 10 `apply_record_edits` calls (200 a call):
   the main session makes it itself. Write each change to `R/<piece>/direct.json` (Know this). Anything bigger is a
   task: `object` or `record` for the FDE agent, and rows that take 10 calls or more a one-off automation, as kinds
   § Object says.
3. **The writer** (`automation:<id>`): a task as kinds § Automation says, so it stops writing wrong values. A page as
   the writer is `outside`: escalate names the app.
4. **Rows or a field to remove** (repeated rows, a field the person agreed to remove): list them under `deletes` in
   `R/<piece>/direct.json` or the task; the deletes step makes them.
5. **The spec**, only when `R/<piece>/tasks.json` holds a task: `R/<piece>/spec.md` in the shape of
   [the short spec](../../../skills/ua-change/references/short-spec-template.md): `## Requested outcome` the issues
   in the person's words; `## Touches` `object · <name> · existing` and each writer; `## Contract` one line per task;
   `## Ready when` each issue counted again at 0, and `deploy <automation>` for a writer; `## Assumptions` with a
   `Check this:` line for every guess.
6. Write the proof `R/<piece>/proofs/tasks.json`.

## Done when

```json
{ "direct": "R/p1/direct.json", "tasks": ["t1"], "deletes": 3 }
```

## If it fails

- Every issue was parked or `as-designed`: nothing in `direct.json` or `tasks.json`. Write this proof with
  `"tasks": []`, then `{ "skipped": true, "why": "every issue was parked: nothing to fix" }` as the proof of
  `approve`, `fix` and `retest`.
- Every issue left waits on another piece's task (`waitsOn` in this step's proof): no task and no spec. Write
  `{ "skipped": true, "why": "its fixes are <p>.<t>" }` as the proof of `approve` only: the `fix` step waits for
  those tasks, then the retest runs as usual.
- The fix is all direct (`tasks.json` empty): write `{ "skipped": true, "why": "the main session makes this fix
  itself" }` as the proof of `approve`: no plan is saved.

## Know this

`R/<piece>/direct.json`:

```json
{ "object": "<objectId>", "fields": [{ "op": "add_picklist_value", "field": "status", "value": "shipped", "asked": "Change it" }],
  "rows": [{ "issue": "1", "keys": "R/p1/issues/1/rows.json", "set": { "status": "shipped" } }], "deletes": [] }
```

- A direct change has the same rules as a task: the question first for a field (when kinds asks it), add and never remove unless the
  answer named a removal, and a read-back.

## Do not

- Make any change here: the fix step makes them.
- Send a big change the direct way to save time, or give a builder a change the main session can make in one call.
