# baseline

**Job.** For a change to an automation that exists: run today's saved version once per acceptance line on seed
records, before the build, so the summary can say what changed.

**Do**

1. Write each line's steps file, `R/<piece>/accept/<n>/steps.json`, as the prove step says
   ([prove](prove.md) § Know this), with today's workflowId from `R/<piece>/context.md`. The prove step reuses
   these files after the build.
2. `node "${CLAUDE_PLUGIN_ROOT}/loops/automation-build-loop/scripts/prove.mjs" --run "R" --piece <piece> --baseline --json`. It seeds each line's records, logs each one for cleanup, starts a test run of the saved
   version, and writes `baseline.md` and `baseline.json` beside each steps file, and `R/<piece>/proof-baseline.json`.
3. Exit 0, 1 or 3 all count: a line today's version fails is what the build changes. Copy
   `R/<piece>/proof-baseline.json` to the step's proof, `R/<piece>/proofs/baseline.json`.

**Done when.** Every line has a `baseline.json` with its run id, and the proof lists them with `"issues": []`, as
the script writes it.

**If it fails**

- The prove script refuses a steps file: fix what it names, and run it again.
- A line would send a message or write to a record that is not a seed record: leave that line out of the baseline,
  and add it to `R/<piece>/design.md` `## Assumptions` with why.
- The tool server is unreachable (the script exits with a connection error): write
  `{ "skipped": true, "why": "<the error>" }` as the proof. The build goes on; the summary says there is no
  before run.

**Know this**

- The baseline's failed lines are not issues, so its proof has none: what today's version fails is what the build
  changes. Never add one, and never start a fix round here.
- A new automation has no baseline: the front door calls this step skip for it.

**Do not**

- Change the automation, or run its deployed version.
- Seed by hand: the prove script seeds, so cleanup finds every record in the run's undo log.
