# finish

**Job.** This piece's part of the finish: its object report and its lines for the closing summary. The front
door finishes the run.

## Do

1. `node "${CLAUDE_PLUGIN_ROOT}/loops/object-build-loop/scripts/object-loop.mjs" report --run "R/<piece>"`. It reads the tasks of this piece's own plan (`R/<piece>/plan.json`) and the evidence in `R/<piece>/evidence/`, and
   writes `R/<piece>/report.xlsx`, `R/<piece>/report.md` (one row per task with its status, evidence and version) and
   `R/<piece>/other-tenant.md` (the steps to repeat the change on another tenant).
2. Write `R/<piece>/summary.md` in the shape [piece lines](../../../loop-kit/nodes/front-door/piece-lines.md) gives, every line
   from the report, the evidence and the escalations, none from memory:
   - first line: `data · <objects> · <proven>/<items> · done` (with checks off, `checks not run` for
     `<proven>/<items>`), or `stopped: <why>`;
   - one line per item: pass, accepted, parked or failed, with its evidence line from `R/<piece>/evidence.md`;
   - **Assumptions**: each line from § Assumptions of `R/<piece>/brief.md` (`R/<piece>/spec.md` on a drafted
     piece), the builders' answered questions included;
   - **Not checked**: the Not checked count from `R/<piece>/dependents.md`, each accepted issue with its reason
     (`R/<piece>/escalations.md`), and a compare that checked the count only;
   - **Open**: each parked issue, each failed build task the person kept with its error, each delete the person
     declined, and, when `R/<piece>/load-steps.md` exists, its steps for the person;
   - **Other tenant**: one line naming `R/<piece>/other-tenant.md` when the change must reach another tenant. A
     changeset (`ua:changeset-manager`) moves the object, never its rows;
   - **Next**: what the person does now, one line;
   - `## For the PRD`: a changed object an app, automation or AI agent with a PRD reads, and what changed for it;
     else `nothing`;
   - `## For the ticket`: what was built and each item's verdict with its evidence line.
3. Write the proof `R/<piece>/proofs/finish.json`.

## Done when

The proof: `{ "summary": "R/<piece>/summary.md", "report": "R/<piece>/report.md" }`, written to `R/<piece>/proofs/finish.json`.

## If it fails

`node "${CLAUDE_PLUGIN_ROOT}/loops/object-build-loop/scripts/object-loop.mjs" report` says there is no plan yet: approve writes `R/<piece>/plan.json`; with none (nothing was built), write
`R/<piece>/summary.md` from the brief and the escalations, and name it as the report too.

## Know this

- The front door's finish reads `R/<piece>/summary.md` into the closing summary and its two `## For` parts into
  the PRD and the ticket. It also offers the cleanup of the run's test records, finishes the plans and runs the
  self-review: none of that is this piece's.
- The run ends on the summary, never on a question.

## Do not

- Ask the person anything, or change anything on the tenant.
