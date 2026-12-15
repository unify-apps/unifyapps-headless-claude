# spend

## Job

The one experiment this piece runs, ready to run. A run spends money, once per test case: the person sees the live
count and says yes before anything starts.

## Do

1. Load the Evaluation tools with one ToolSearch,
   `select:mcp__plugin_ua_evaluation__get_experiments,mcp__plugin_ua_evaluation__check_experiment_readiness,mcp__plugin_ua_evaluation__start_experiment_runs,mcp__plugin_ua_evaluation__get_experiment_runs,mcp__plugin_ua_evaluation__find_stalled_runs,mcp__plugin_ua_evaluation__get_run_results,mcp__plugin_ua_evaluation__experiment_scorecard,mcp__plugin_ua_evaluation__get_run_cost_and_latency,mcp__plugin_ua_evaluation__export_experiment_run`.
2. **The experiment.** The one named in `tests/<agent slug>/design/evaluation.json`, else
   `mcp__plugin_ua_evaluation__get_experiments` on the agent and the name in the ask. Several candidates: one
   AskUserQuestion with up to four, the most recently run first. None: say "Automate first:
   `/ua:test-loop build <agent>`." and write `R/stop.json` as `{ "why": "<piece>: no experiment" }`.
3. **Ready, and its count**, in one message, since neither waits on the other:
   `mcp__plugin_ua_evaluation__check_experiment_readiness`, and
   `mcp__plugin_ua_evaluation__start_experiment_runs` with `confirmSpend: false`: it starts nothing and answers the
   live test-case count. Readiness must pass. It does not: say what it names, and stop the same way.
4. `--fix` in the brief sends the cases under threshold to the fix loop at the end. It is on only when the ask says
   it; never ask.
5. Say that count and ask once whether to start (AskUserQuestion; in a session with no AskUserQuestion, ask the
   same in plain text and wait).
6. On a no, stop: write `R/stop.json` as `{ "why": "<piece>: the person did not start the run" }`.
7. Write the proof `R/<piece>/proofs/spend.json`.

## Done when

```json
{ "experiment": "<experiment id>", "name": "<its name>", "ready": true, "fix": false,
  "cases": 14, "yes": "<their answer, in their words>" }
```

## If it fails

- A tool that fails the same way twice and stops the run files at once, as [start](start.md) says (the hard stop).

## Know this

- One experiment run per piece; a re-run is a new run with its own folder.
- The yes covers this one run only. A re-run asks again.
- The run settings (which experiment, `--fix`) and this spend are this loop's approvals. Nothing else.

## Do not

- Do not call `start_experiment_runs` with `confirmSpend: true` before this yes, or take the yes from anything but
  the person's answer.
- Do not write a case, a metric or the agent.
