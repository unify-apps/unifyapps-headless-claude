# scores-after

## Job

The same experiment run again on the saved draft and its scorecard compared with the before: no metric may score
worse than before.

## Do

1. **The yes.** On the `evaluation` way the before is the evaluation run the person named: ask the cost once, as
   [scores-before](scores-before.md) steps 1 and 2 say, for this one run. Otherwise, when
   `R/<piece>/proofs/scores-before.json` says skipped (the person said no to its cost), write
   `{ "skipped": true, "why": "no before scores: <its why>" }` to `R/<piece>/proofs/scores-after.json`, and stop
   here.
2. `mcp__plugin_ua_evaluation__start_experiment_runs` with `confirmSpend: true`, then
   `mcp__plugin_ua_evaluation__experiment_scorecard` once the run ends, into `R/<piece>/scores-after.md`.
3. **Compare** each metric with the before. A metric that scores worse is an issue: its id `metric:<name>`, the two
   scores and the cases that went down. A case of an issue that still fails is that issue's.
4. **Issues**: a round as [retry](retry.md) says, then [retest](retest.md) and this step again, up to the `limit` line
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --piece <piece>` prints for scores-after.
   Past it: [escalate](escalate.md).
5. Write the proof `R/<piece>/proofs/scores-after.json`.

## Done when

```json
{ "run": "<run id>", "before": [{ "name": "answer correctness", "score": 0.71 }],
  "after": [{ "name": "answer correctness", "score": 0.86 }], "issues": [], "answers": [] }
```

## If it fails

- The run does not end in 15 minutes: wait for it in the background; the step stays open until it ends.

## Know this

- A metric that moves by less than one case's weight is noise: say so, and keep it as a pass.

## Do not

- Run it again to get a better score, or ask the cost twice.
