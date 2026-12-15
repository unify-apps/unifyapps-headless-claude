# uses

**Job.** Find what uses it: every automation, page and code app that reads or writes each object this piece
changes. Approve shows it as the object's Used by line; after a move, each one becomes a repoint task of this
piece's own plan.

## Do

1. `node "${CLAUDE_PLUGIN_ROOT}/loops/object-build-loop/scripts/object-loop.mjs" dependents --object <id> [--object <id> …] --run "R/<piece>"`, with `--tag <tag>` for each tag the person named and
   `--word <word>` for another name the automations may use for the object. It takes a minute or more.
2. It joins the solution's own wiring, the automations and apps of the other solutions that hold the object, the
   tenant's automations whose name or tag matches (opened and read for the object), every app's data sources
   and every code app's source, into `R/<piece>/dependents.json` and `R/<piece>/dependents.md`: one row per automation, page or
   code app, reads or writes, inside or outside the solution, deployed or not, and the builder that owns it.
3. Read `R/<piece>/dependents.md`. Mark each row the change breaks: a move breaks every row; a field removed, renamed
   or retyped breaks the rows that read or write that field. The `plan` step names a piece for each.

## Done when

The proof, copied from `R/<piece>/dependents.json`:
`{ "dependents": "R/<piece>/dependents.json", "users": <n>, "outside": <n>, "notChecked": ["<line>", …] }`, written to `R/<piece>/proofs/uses.json`.

A new object that nothing can use yet: `{ "skipped": true, "why": "a new object: nothing uses it yet" }`.

## If it fails

A search that failed is a line in the Not checked list. Run the command once more; when it fails again, keep
the line and go on.

## Know this

- No tool lists everything that uses an object across the tenant. The Not checked list names what no search
  reached; approve says it with the counts.
- At most 60 automations are opened; the rest are named under Not checked.
- A code app names its objects in its source, so only the source read finds it.
- On the model way the target decides this step: run for an object that exists, skipped for a new one, which
  nothing uses yet. On the rows and move ways it always runs.

## Do not

- Say "nothing uses it": say what was searched and what was not.
- Repoint anything here: each repoint is a task of this piece's plan, sent at its build.
