# finish

## Job

This piece's own part of the finish: its lines for the closing summary, in `R/<piece>/summary.md`, read from the
run's files, in the shape [piece lines](../../../loop-kit/nodes/front-door/piece-lines.md) gives every piece. The
front door offers the cleanup, writes back to the ticket and says the summary.

## Do

1. Read the proofs in `R/<piece>/proofs/` (the person's answers are in each step's `answers`), each issue's
   `R/<piece>/issues/<n>/cause.md` and `R/<piece>/direct.json`.
2. Write `R/<piece>/summary.md` (Know this).
3. Anything in this loop's steps, scripts or tools that made the run slower or wrong: one
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals add --run "R" --key <short-key> --stage <step> --reason "<what happened>"` each.
4. Write `{ "summary": "R/<piece>/summary.md" }` to `R/<piece>/proofs/finish.json`: the piece is finished.

## Done when

`summary.md` has every section below, each from a file of the run.

## If it fails

- A proof is missing because the run stopped: say the step as `not run (the run stopped)`, never as passed.

## Know this

`R/<piece>/summary.md`:

```markdown
object · <name> · <fixed>/<issues> fixed, <accepted> accepted, <parked> parked
- 1 fixed · cause writer: <automation> · 37 rows wrong → 0 · writer fixed and deployed
- 2 fixed · cause field: status had no code shipped · added
Exists now: <the object and each writer changed, with their links>
Deleted: <each delete, with its count; or none>
Not proven: <each issue the person accepted, with its last count; or none>
As designed: <each issue that does what its PRD line says, with the line and `/ua:build-loop <the change>`; or none>
Open: <each issue parked or escalated, with why; or none>
Assumptions: <each Check this: line; or none>

## For the PRD
- <nothing: the fix loop never changes the PRD>

## For the ticket
- <one comment: the cause, what changed, the counts before and after; or nothing>
```

## Do not

- Write to the ticket or update the PRD: the front door does.
- Say an issue is fixed that no count after proves.
