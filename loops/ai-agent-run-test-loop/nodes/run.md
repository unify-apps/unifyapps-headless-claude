# run

## Job

Start the run the person said yes to, wait for its end in the foreground, write down every case's scores (the record
of this run), and say what happens to the cases under threshold: the AI agent fix loop takes them when the ask said
`--fix`, else they are named as the next command.

## Do

1. `mcp__plugin_ua_evaluation__start_experiment_runs` with `confirmSpend: true`. Note its run id.
2. Poll `mcp__plugin_ua_evaluation__get_experiment_runs` every 30 s, waiting in the foreground with
   `node "${CLAUDE_PLUGIN_ROOT}/skills/app-test-author/scripts/loop.mjs" pause --seconds 30`. One line per poll with
   the progress: a statement, never a question.
3. After 30 polls (15 minutes), call `mcp__plugin_ua_evaluation__find_stalled_runs` once. A stalled execution is
   reported as stalled, never as failed, and the report is written without it.
4. **Read, all in one message**: `mcp__plugin_ua_evaluation__get_run_results` (every case, every metric, the
   judge's reason), `mcp__plugin_ua_evaluation__experiment_scorecard`,
   `mcp__plugin_ua_evaluation__get_run_cost_and_latency`; `mcp__plugin_ua_evaluation__export_experiment_run` saved
   whole as `tests/<agent slug>/runs/<runId>/results.json`.
5. **Report**: write `tests/<agent slug>/runs/<runId>/report.md`: the scorecard (each metric: score, threshold,
   pass or fail), one row per case (id, journey, each metric's score, the judge's reason in one line, under or over
   threshold), cost and latency, and the last ten runs from `tests/<agent slug>/runs/history.jsonl` (one line per
   run appended now: run id, time, scores per metric, cases under threshold). Copy the report to
   `~/Downloads/<agent>-<experiment>-Eval-<date>.md`.
6. **Hand over.** No case under threshold: say so with the report path, and write `"next": "none"`. Cases under
   threshold, and the spend proof says `fix`: once this piece's finish is done, load `ua:repair-loop` with the Skill
   tool and `<agent> <runId>`, and follow it from its first step to its stop fact. Cases under threshold, no
   `--fix`: name `/ua:repair-loop <agent> <runId>` as the next command, with the count.
7. Write the proof `R/<piece>/proofs/run.json`.

## Done when

```json
{ "runId": "<run id>", "status": "completed | stalled", "stalled": [],
  "report": "<full path of report.md>", "copy": "<full path of the copy>", "cases": 14, "over": 11, "under": ["ODA-004"],
  "next": "none | repair-loop (started) | /ua:repair-loop <agent> <runId> (named)" }
```

## If it fails

- A tool that fails the same way twice and stops the run files at once, as [start](start.md) says (the hard stop).
- The fix loop stops before it changes anything: name `/ua:repair-loop <agent> <runId>` as the next command.

## Know this

- The wait is in the foreground so the turn never ends while the run works.
- A judge's reason that blames the expectation (the case, not the agent) is named in the report as a case to fix
  with `/ua:test-loop discover <agent>`.
- No credential or customer record goes in the report: it holds the cases' own inputs and the agent's answers only.
- The fix loop opens its own run and asks its own questions; this run's report is still the record of this run.

## Do not

- Do not wait with a background sleep, or end the run early.
- Do not write a score from memory: every number is from a read of this run.
- Do not change the agent here, or start the fix loop without `--fix` in the ask.
