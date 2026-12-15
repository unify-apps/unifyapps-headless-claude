# build

## Job

The agent-builder runs this piece's tasks from the piece's own plan, each with its read-back.

## Do

1. Send this piece's tasks and handle every report, question and fault in another entity as
   [builders](../../../loop-kit/nodes/front-door/builders.md) says. Its `send` line carries `--spread`: the dataset
   and metric tasks wait on nothing, so each goes to its own agent-builder at once, and the experiment follows when
   both are done. The builders run in the background: go on, and come back on their reports.
2. When every task is `done` in `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan get <plan> --json`, copy each task's
   status and the builder's read-back line into the proof `R/<piece>/proofs/build.json`.

## Done when

```json
{ "planId": "pl_1", "tasks": [{ "id": "t1", "status": "done" }, { "id": "t2", "status": "done" }, { "id": "t3", "status": "done" }],
  "readBack": { "dataset": "list_dataset_items: 12 items", "metrics": "test_metric passed on 2 metrics", "experiment": "check_experiment_readiness: ready" } }
```

## If it fails

- A task ends `failed` after its two tries, or a line says `Run plan finish <plan> --failed --reason …`: run
  `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan finish <plan> --failed --reason "<the builder's error, in one line>" --json`
  as written, write `R/stop.json` as `{ "why": "<piece>: plan failed: <that error>" }`, and stop.
- A tool that fails the same way twice and stops the run files at once, as [start](start.md) says (the hard stop).
- A failed task that names `causeElsewhere` (the agent itself, a tool it calls):
  [escalate](../../../loop-kit/nodes/front-door/escalate.md) asks the person. Never change the agent here.

## Know this

- Every write is a plan task with a read-back through the agent-builder.
- A plan that did not fail is finished by the front door's finish, once the gate passes.

## Do not

- Do not send a builder by hand, answer a builder's question for the person, or start the experiment.
