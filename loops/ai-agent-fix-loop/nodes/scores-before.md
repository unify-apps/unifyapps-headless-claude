# scores-before

## Job

The agent's evaluation experiment run once on today's version, its scorecard kept as the before, so the fix is
scored before and after. Each run costs one call per test case, so the person says yes to that cost first.

## Do

1. `mcp__plugin_ua_evaluation__start_experiment_runs` on the agent's experiment with `confirmSpend: false`: it
   starts nothing and answers the live test-case count.
2. One AskUserQuestion: "Scoring <agent> runs <n> test cases, once before the fix and once after. Run them?", with
   **Run both** and **Skip the scores**, each with what it does. In a session with no AskUserQuestion, ask the same
   in plain text and wait.
3. On **Skip the scores**: write `{ "skipped": true, "why": "the person said no to the cost of <n> test cases" }`
   to `R/<piece>/proofs/scores-before.json`, and stop here. The fix is judged by its replays alone.
4. On **Run both**: `mcp__plugin_ua_evaluation__start_experiment_runs` with `confirmSpend: true`, then
   `mcp__plugin_ua_evaluation__experiment_scorecard` once the run ends, into `R/<piece>/scores-before.md`.
5. Write the proof `R/<piece>/proofs/scores-before.json`.

## Done when

```json
{ "experiment": "<id>", "run": "<run id>", "cases": 24, "yes": "<the person's words>",
  "metrics": [{ "name": "answer correctness", "score": 0.71 }] }
```

## If it fails

- The run does not end in 15 minutes: say so in one line, and go on to reproduce; read the scorecard when it ends.

## Know this

- The yes here covers the after run too: scores-after asks nothing more.
- The scorecard is read, never changed: a case the person thinks is wrong is a case fix for
  `/ua:test-loop discover <agent>`.

## Do not

- Start a run with `confirmSpend: true` before the person said yes, or ask twice.
