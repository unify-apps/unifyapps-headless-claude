# finish

## Job

This piece's own part of the finish: its lines for the closing summary, in `R/<piece>/summary.md`, read from the
run's files, in the shape [piece lines](../../../loop-kit/nodes/front-door/piece-lines.md) gives every piece, and
its devices released. The front door updates the PRD, writes back to the ticket and says the summary.

## Do

1. Read the proofs in `R/<piece>/proofs/` (the person's answers are in each step's `answers`), the issue logs and
   retest files in `R/<piece>/issues/`, the handoff notes and the sheets.
2. Every device of this piece released, and no request of its run left in the queue:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" queue list --run "R/<piece>"` lists none open.
3. Write `R/<piece>/summary.md` (Know this).
4. Anything in this loop's steps, scripts or tools that made the run slower or wrong: one
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals add --run "R" --key <short-key> --stage <step> --reason "<what happened>"` each.
5. Write `{ "summary": "R/<piece>/summary.md" }` to `R/<piece>/proofs/finish.json`: the piece is finished.

## Done when

`summary.md` has every section below, each from a file of the run.

## If it fails

- A proof is missing because the run stopped: say the step as `not run (the run stopped)`, never as passed.

## Know this

`R/<piece>/summary.md`:

```markdown
app · <App> · <verified>/<issues> verified, <accepted> accepted, <escalated> escalated · Published: no
- RP1-01 verified on a device · cause state: <one line> · replay R/p1/repro/RP1-01/replay-1/
Exists now: <each page, module or automation changed, with its draft version and link>
Not proven: <each issue the person accepted, with its evidence; or none>
As designed: <each issue that does what its PRD line says, with the line and `/ua:build-loop <the change>`; or none>
Open: <each issue parked, escalated or left to the person, with its question; or none>
Assumptions: <each Check this: line; or none>
Before/after: <each sheet's path; each fixed issue with no sheet and why>
Deployed or published: <each automation deployed with its version and callers; each agent published or kept as a draft; or none>
Same bug elsewhere: <the lines sweep check printed; or, when sweep was not run, "not looked for: say **sweep it**">
Handoff notes: <each renderer bug's note; or none>
Platform: <each www commit on its branch, never pushed; or none>

## For the PRD
- nothing: the fix loop never changes the PRD
## For the ticket
- <one comment per ticket: the cause, what changed, how it was proven, any limits, and `Tested on: <build> · Fixed in: <draft version>`; or nothing>
```

- Everything is a draft the Preview app shows: a client build runs the published app, so the person publishes
  when it should get the fixes.

## Do not

- Publish the app, update the PRD, or write to the ticket: the front door writes back, on the person's yes.
- Say an issue is verified that no retest file shows.
