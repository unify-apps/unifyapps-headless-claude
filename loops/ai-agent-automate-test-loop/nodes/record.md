# record

## Job

The record the run loop reads: `tests/<agent slug>/design/evaluation.json`, from the builder's read-backs.

## Do

1. Write `tests/<agent slug>/design/evaluation.json`: the dataset id, the metric ids each with the check it stands
   for, the experiment id, and per case its dataset item id, or `noMetric` with the check no metric can express
   (a case that could not be made into an item, named).
2. Read the item ids from the builder's read-back of `mcp__plugin_ua_evaluation__list_dataset_items`, never from
   memory.
3. Write the proof `R/<piece>/proofs/record.json`.

## Done when

```json
{ "evaluation": "<full path of evaluation.json>", "items": 12, "metrics": 2, "experiment": "<experiment id>", "noMetric": [] }
```

Every approved case has a dataset item id in `evaluation.json`, or is named there as one no metric can express;
the metrics exist and passed `mcp__plugin_ua_evaluation__test_metric`; the experiment is ready.

## If it fails

- A tool that fails the same way twice and stops the run files at once, as [start](start.md) says (the hard stop).

## Know this

- `evaluation.json` is a local file in the tests folder; the run loop starts the experiment it names.

## Do not

- Do not write an id by hand that no read-back holds.
