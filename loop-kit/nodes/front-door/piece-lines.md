# piece lines: a piece's part of the closing summary

Read from a piece's `finish` how-to, in every loop a front door runs. Every piece writes `R/<piece>/summary.md` in this shape;
the front door's [finish](finish.md) copies its lines into the closing summary and reads its two `## For` parts
once for the whole run.

**Job.** One file per piece: what it built and what it proved, each line from a proof or a read of this run.

## Do

1. Read the piece's proofs in `R/<piece>/proofs/` (the person's answers are in each step's `answers`), its spec or
   design, and the files its own `finish.md` names.
2. Write `R/<piece>/summary.md`:

   ```markdown
   <kind> · <name> · <passed>/<lines> lines passed, <accepted> accepted | checks not run · done | stopped: <why>
   - <one line per acceptance line or item: pass, accepted, parked or failed, with its run id or evidence>
   Exists now: <each thing built or changed, with its link>
   Not proven: <each issue the person accepted, with its evidence; or none>
   Open: <each issue parked, or left open when the run stopped; or none>
   Assumptions: <each Check this: line and each default the run chose; or none>
   <the loop's own lines, as its finish.md lists them>

   ## For the PRD
   - <what changed that the thing's PRD says: a new acceptance line, a changed screen, trigger or contract; or nothing>

   ## For the ticket
   - <what was built, and each acceptance line's verdict with its run id; or nothing>
   ```

## Done when

`R/<piece>/summary.md` has its first line, its lines, and both `## For` headings (empty parts say `nothing`).

## If it fails

- A proof is missing because the run stopped: say that step as `not run (the run stopped)`, never as passed.

## Know this

- An accepted line counts as accepted, never as passed. A line with no run id or read behind it is not a pass.
- With checks off, the line counts say `checks not run`, once.
- The front door writes from `## For the PRD` and `## For the ticket`: a piece never saves a PRD or writes to
  the ticket.

| Loop | `<kind>` | Its own lines |
| --- | --- | --- |
| app | `app` | passes per page and width, browser checks, loading, sheets, `Published: no`, advisory |
| automation | `automation` | before and after, warnings, deployed to `<environment>` or not deployed: `<why>` |
| object | `data` | not checked, other tenant, next |
| ai-agent | `agent` | built, the draft and published versions, next |

A loop not in this table names its `<kind>` and its own lines in its own `finish.md`.

## Do not

- Write a line from memory, or leave out a `## For` heading.
