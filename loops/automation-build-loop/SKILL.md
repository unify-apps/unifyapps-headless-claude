---
name: automation-build-loop
description: The automation piece of /ua:build-loop. Builds one automation through its own plan, proves each acceptance line with a test run on seed records, runs the best-practice report, and deploys and proves the real trigger when the run calls for it. Reached only through /ua:build-loop, which walks its steps with the build loop's steps command; to build an automation, use /ua:build-loop.
user-invocable: false
---

# Automation build loop

This loop is a piece of a `/ua:build-loop` run, never a run of its own. When the person asks to build or change
an automation, a workflow, a sync or a schedule, load `ua:build-loop` and follow it.

- Its steps, their order and which ones the run may skip are in `graph.json` beside this file.
- Each step it does has its how-to in `nodes/<step>.md`; the build loop's `steps --piece` names the next step and
  its how-to. A step is done when its how-to writes its proof, `R/<piece>/proofs/<step>.json`.
- `scripts/prove.mjs` runs the test runs the check steps' proofs come from. A check step runs its own fix rounds
  (`nodes/fix.md`) and, past their limit, asks the person (`nodes/escalate.md`).
