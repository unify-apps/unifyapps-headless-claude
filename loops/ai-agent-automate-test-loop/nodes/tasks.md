# tasks

## Job

The approved conversations (none approved here), the run settings, and this piece's dataset, metric and experiment tasks.

## Do

1. **The cases.** Read `tests/<agent slug>/design/cases.json`. None, or none approved: say "No approved cases for
   <agent>. Run `/ua:test-loop discover <agent>` first." and write `R/stop.json` as
   `{ "why": "<piece>: no approved cases" }`. Only approved cases go further; the rest are named and left out.
2. **Settings**, one AskUserQuestion, at most four questions: the dataset (add to the agent's existing one, or a new
   one named after the agent and the PRD version); the judge model when a case needs a judge.
3. Write `R/<piece>/tasks.json` as the example shows, with the settings' dataset in the dataset task and their judge
   model in the metric task. The dataset and metric tasks wait on nothing, so two builders make them at once; the
   experiment waits on both:
   - **dataset**: `mcp__plugin_ua_evaluation__create_dataset` when new, then `mcp__plugin_ua_evaluation__add_test_cases`,
     one item per approved case: the input is the conversation's user turns, the expected output the case's
     `expected`, the metadata its id, journey, priority, `source` and the tool calls its steps expect (`Agent calls
     <tool> with <inputs>`). A case with an item already is updated. Read back with
     `mcp__plugin_ua_evaluation__list_dataset_items`.
   - **metric**: for each kind of check the cases use, one metric from `mcp__plugin_ua_evaluation__get_metric_library`
     or made with `mcp__plugin_ua_evaluation__create_metrics` (exact match, contains, tool called, a judge whose
     rubric is the case's `expected` sentence, with the settings' judge model), each tried once with
     `mcp__plugin_ua_evaluation__test_metric` on one item.
   - **experiment**: `mcp__plugin_ua_evaluation__create_experiments` binding the agent, the dataset and the metrics,
     with the thresholds the PRD's Rollout section gives; `mcp__plugin_ua_evaluation__check_experiment_readiness`
     must pass. It is created, never started.
4. Write `R/<piece>/spec.md` as the example shows, then the proof `R/<piece>/proofs/tasks.json`.

```json
[{ "id": "t1", "title": "Dataset Order Desk assistant PRD v2", "kind": "dataset", "dependsOn": [], "entity": { "kind": "dataset", "name": "Order Desk assistant PRD v2" }, "proof": "list_dataset_items reads back one item per approved case, each with its case id in its metadata.", "body": ["Build: a new dataset Order Desk assistant PRD v2 with add_test_cases, one item per approved case.", "Asked: the approved conversations of Order Desk assistant, for its evaluation.", "Read: tests/order-desk-assistant/design/cases.json, the approved cases only.", "Done when: each approved case has one item, its case id in the item's metadata.", "Read back: list_dataset_items."] },
 { "id": "t2", "title": "Metrics for Order Desk assistant", "kind": "metric", "dependsOn": [], "entity": { "kind": "metric", "name": "Order Desk assistant answer judge" }, "proof": "Each metric passed test_metric on one item.", "body": ["Build: a judge metric whose rubric is each case's expected sentence, and a tool-called metric.", "Judge model: <the judge model the settings chose>.", "Asked: a metric for each kind of check the approved cases use.", "Read: get_metric_library first; create_metrics only for a check it lacks; tests/order-desk-assistant/design/cases.json, the approved cases only, for the checks and the one item each metric is tried on.", "Done when: each metric passed test_metric on one item.", "Read back: test_metric on one item each."] },
 { "id": "t3", "title": "Experiment Order Desk assistant PRD v2", "kind": "experiment", "dependsOn": ["t1", "t2"], "entity": { "kind": "experiment", "name": "Order Desk assistant PRD v2" }, "proof": "check_experiment_readiness passes; the experiment is not started.", "body": ["Build: an experiment binding Order Desk assistant, the dataset and the metrics, with the PRD's thresholds.", "Asked: an evaluation the run loop can start.", "Read: the PRD's Rollout section for the thresholds.", "Done when: check_experiment_readiness passes; the experiment is not started.", "Read back: check_experiment_readiness."] }]
```

```markdown
# Order Desk assistant evaluation
## Requested outcome
The approved conversations of Order Desk assistant become an evaluation the run loop can start.
## Touches
- dataset · Order Desk assistant PRD v2 · new
- metric · Order Desk assistant answer judge · new
- experiment · Order Desk assistant PRD v2 · new
## Contract
- dataset · create · Order Desk assistant PRD v2: one item per approved case
- metric · create · Order Desk assistant answer judge: the judge each case's expected sentence needs
- experiment · create · Order Desk assistant PRD v2: the agent, the dataset and the metrics, ready, not started
## Ready when
- check_experiment_readiness passes for the experiment.
```

## Done when

```json
{ "approved": 12, "leftOut": ["ODA-013", "ODA-014"], "dataset": "existing: <its name> | new: <agent> PRD v<n>",
  "judgeModel": "<model> | none", "asked": true, "tasks": "R/<piece>/tasks.json", "spec": "R/<piece>/spec.md" }
```

`R/<piece>/tasks.json` has the three tasks in that order, the metric task depending on nothing.

## If it fails

- A tool that fails the same way twice and stops the run files at once, as [start](start.md) says (the hard stop).

## Know this

- Every approved case goes into the dataset task (an item under the same id is updated, never duplicated); one whose
  check no metric can express is named after the build, in `record`.
- The settings' answers go into the tasks, so they reach the agent-builder and no builder asks again. They are this
  loop's own approval; the plan's is the approve step's.
- An existing dataset is changed in place (its `entity` names it, its Touches line says `existing`); a metric is
  always new, its name dated when taken, since a changed metric changes every experiment that uses it.

## Do not

- Do not approve, write or change a case: one with no approval goes back to `/ua:test-loop discover <agent>`.
- Do not ask more than four questions, or more than one AskUserQuestion.
- Do not start the experiment, write the agent, or propose the plan: this piece's approve does that.
