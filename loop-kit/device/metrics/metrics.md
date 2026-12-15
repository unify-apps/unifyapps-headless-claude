<!-- loop-kit's copy of skills/native-loops/loop-run-metrics/SKILL.md, kept the same until every loop reads this one. -->

# Native metrics

A run that cannot be measured cannot be improved. `collect` fills `receipt.json.metrics` once per run; `analyze` renders the ledgers across runs. Both read only. The run-analytics report (tokens per stage and agent, skill and loop calls, issue flow) is `native-report`, rendered from the run's run log only when the person asks; this block is the receipt and the cross-run ledger it can quote.

| Situation | Read | Acceptance |
| --- | --- | --- |
| A run is finishing | [Receipt metrics](references/receipt-metrics.md) | `receipt.json` has `metrics` with `outcome` and every count sourced from a file |
| Someone asks how the loops perform | [Analyze](references/analyze.md) | the runs ledger, the question stats and the refusal and failure tables, with the run folders they came from |

Script: `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/metrics.mjs" --help` (Node 22, no packages). Every goal calls `collect` when it finishes.
