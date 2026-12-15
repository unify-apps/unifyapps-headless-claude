# finish

**Job.** This piece's own part of the finish: its lines for the closing summary, in `R/<piece>/summary.md`, read
from the run's files, in the shape [piece lines](../../../loop-kit/nodes/front-door/piece-lines.md) gives every piece. The front
door offers the cleanup, updates the PRD, writes back to the ticket and says the summary.

**Do**

1. Read the proofs in `R/<piece>/proofs/` (the person's answers are in each check's `answers`),
   `R/<piece>/design.md` (`spec.md` on a drafted piece) and each line's `result.md` and `deployed.md`.
2. Write `R/<piece>/summary.md` (Know this).
3. Anything in this loop's steps, script or tools that made the run slower or wrong (a refused steps file, a tool
   that answered success and read back otherwise, a step that needed two tries): one
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals add --run "R" --key <short-key> --stage <step> --reason "<what happened>"` each.
4. Write `{ "summary": "R/<piece>/summary.md" }` to `R/<piece>/proofs/finish.json`: the piece is finished.

**Done when.** `summary.md` has every section below, each from a file of the run.

**If it fails**

- A proof is missing because the run stopped: say the step as `not run (the run stopped)`, never as passed.

**Know this**

`R/<piece>/summary.md`:

```markdown
automation · <name> · <passed>/<lines> lines passed, <accepted> accepted | checks not run · deployed to <environment> | not deployed: <why>

## Lines
- A1 pass · test run <id> · deployed run <id>
- A2 accepted · test run <id> · still differs: <what>
- A3 pass · test run <id> · cannot prove here: <why> · steps in R/<piece>/test-steps.md

## Built
- <what each plan task built, one line each, with the automation's link>

## Before and after
- <the baseline's result per line, or "new automation">

## Not proven
- <each issue the person accepted, with what still differs, or "none">

## Open
- <each issue the person parked, or each issue left when the run stopped, or "none">

## Warnings
- <best-practice warnings with the score, notes from deployed runs, a builder's deploy outside its task, or "none">

## For the PRD
- <what the build changed that the PRD says: a new acceptance line, a changed trigger or contract; or "no change">

## For the ticket
- <one comment: what was built, each line's verdict and run id, deployed or not>
```

- An accepted line is counted as accepted, never as passed.

**Do not**

- Delete the test records, update the PRD, or write to the ticket: the front door does.
- Say a line passed that no run id proves.
