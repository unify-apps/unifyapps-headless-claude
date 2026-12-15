# finish

## Job

This piece's own part of the finish: its lines for the closing summary, in `R/<piece>/summary.md`, read from the
run's files, in the shape [piece lines](../../../loop-kit/nodes/front-door/piece-lines.md) gives every piece. The
front door offers the cleanup, updates the PRD, writes back to the ticket and says the summary.

## Do

1. Read the proofs in `R/<piece>/proofs/` (the person's answers are in each step's `answers`), each issue's
   `R/<piece>/issues/<n>/cause.md`, each line's `baseline.md` and `result.md`, and the sweep files.
2. Write `R/<piece>/summary.md` (Know this).
3. Anything in this loop's steps, scripts or tools that made the run slower or wrong (a refused steps file, a tool
   that answered success and read back otherwise, a step that needed two tries): one
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals add --run "R" --key <short-key> --stage <step> --reason "<what happened>"` each.
4. Write `{ "summary": "R/<piece>/summary.md" }` to `R/<piece>/proofs/finish.json`: the piece is finished.

## Done when

`summary.md` has every section below, each from a file of the run.

## If it fails

- A proof is missing because the run stopped: say the step as `not run (the run stopped)`, never as passed.

## Know this

`R/<piece>/summary.md`:

```markdown
automation · <name> · <fixed>/<issues> fixed, <accepted> accepted, <parked> parked · deployed to <environment> | not deployed: <why>
- 1 fixed · cause step: <one line> · before run <id> failed · after run <id> passed
- 2 parked · not reproduced in 2 runs on seed records
Exists now: <the automation, its saved and deployed version, with its link>
Not proven: <each issue the person accepted, with what still differs; or none>
As designed: <each issue that does what its PRD line says, with the line and `/ua:build-loop <the change>`; or none>
Open: <each issue parked, with why; or none>
Assumptions: <each Check this: line; or none>
Callers checked: <each caller and its run; or none>
Not checked: <each page caller no piece retested; or none>
Warnings: <best-practice warnings with the score; or none>
Same bug elsewhere: <the lines sweep check printed; or, when sweep was not run, "not looked for: say **sweep it**">

## For the PRD
- <only when a fix changed what the PRD says, such as a corrected acceptance line; else nothing>

## For the ticket
- <one comment: the cause, what changed, how it was proven (the run ids), any limits; or nothing>
```

- An accepted issue is counted as accepted, never as fixed. A fix the person kept as a draft says
  `not deployed: kept as a draft`.

## Do not

- Delete the seed records, update the PRD, or write to the ticket: the front door does.
- Say an issue is fixed that no after run proves.
