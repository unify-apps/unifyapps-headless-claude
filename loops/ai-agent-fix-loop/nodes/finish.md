# finish

## Job

This piece's own part of the finish: its lines for the closing summary, in `R/<piece>/summary.md`, read from the
run's files, in the shape [piece lines](../../../loop-kit/nodes/front-door/piece-lines.md) gives every piece. The
front door updates the PRD, writes back to the ticket and says the summary.

## Do

1. Read the proofs in `R/<piece>/proofs/` (the person's answers are in each step's `answers`), each issue's
   `R/<piece>/issues/<n>/` (cause, answers before and after) and the two scorecards.
2. Write `R/<piece>/summary.md` (Know this).
3. Anything in this loop's steps or tools that made the run slower or wrong (a tool that answered success and read
   back otherwise, a step that needed two tries): one
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals add --run "R" --key <short-key> --stage <step> --reason "<what happened>"` each.
4. Write `{ "summary": "R/<piece>/summary.md" }` to `R/<piece>/proofs/finish.json`: the piece is finished.

## Done when

`summary.md` has every section below, each from a file of the run.

## If it fails

- A proof is missing because the run stopped: say the step as `not run (the run stopped)`, never as passed.

## Know this

`R/<piece>/summary.md`:

```markdown
agent · <name> · <fixed>/<issues> fixed, <accepted> accepted, <parked> parked · published v<n> | kept as a draft
- 1 fixed · cause tool: <one line> · before <trace id> wrong · after <trace id> right
- 2 parked · answered right twice
Exists now: <the agent, its draft and published versions, with its link>
Deployed: <each tool's automation deployed with its version; each kept undeployed; or none>
Not proven: <each issue the person accepted; or none>
As designed: <each issue that does what its PRD line says, with the line and `/ua:build-loop <the change>`; or none>
Open: <each issue parked, each wrong case named for /ua:test-loop discover <agent>; or none>
Assumptions: <each Check this: line; or none>
Scores: <each metric before → after; or not run: <why>>
Next: <the open issues, or /ua:test-loop run <agent>>

## For the PRD
- <only when a fix changed what the PRD says; else nothing>

## For the ticket
- <one comment: the cause, what changed, how it was proven (the trace ids), published or not; or nothing>
```

## Do not

- Update the PRD or write to the ticket: the front door does.
- Say an issue is fixed that no replay after proves.
