# approve

## Job

Save and start this piece's plan, as the front door's approve does, with one question first when the plan changes
a dataset that already exists: other experiments read it, and the change is made in place.

## Do

1. **An existing dataset.** When the `dataset` task changes the agent's existing dataset (its Touches line says
   `existing`): load `mcp__plugin_ua_evaluation__get_experiments` with one ToolSearch,
   `select:mcp__plugin_ua_evaluation__get_experiments`, call it on the agent, then one AskUserQuestion before
   anything is saved: "Change the existing dataset <name>? <what the task adds or updates, in one line>. Read by:
   <the experiments it names for that dataset, or none>". Options: **Change it** · **Make a new dataset instead** ·
   **Keep for later**.
   - **Change it**: write `R/<piece>/dataset-yes.json` as `{ "yes": "<their answer, in their words>" }`.
   - **Make a new dataset instead**: change that task to a new dataset named for this PRD version, as
     [tasks](tasks.md) says for a new one, and its Touches line to `new`.
   - **Keep for later**: write `R/stop.json` as `{ "why": "<piece>: the person kept the dataset change for later" }`.
   A plan that only makes new datasets asks nothing here.
2. **Save and start the plan** as [the front door's approve](../../../loop-kit/nodes/front-door/approve.md) says,
   from its step 2 (the one question when the person asked to see the plans) on, with three differences: its step 3
   keeps `R/<piece>/spec.md` as `tasks` wrote it, word for word; this piece leaves no question open, so its step 4
   asks nothing; its step 6 line has no `Checks:` part, since a test piece has no check step.
3. Write the proof `R/<piece>/proofs/approve.json`.

## Done when

```json
{ "plan": "e_…", "asked": false, "dataset": "new" }
```

With an existing dataset: `"dataset": "<id>"`, `"datasetYes": "<their answer>"`.

## If it fails

- The person answers **Change something** at the front door's question: change the tasks as they say, then ask again.

## Know this

- A new dataset changes nothing another experiment reads, so it needs no yes beyond the plan.

## Do not

- Save the plan, or send a dataset task, before the answer to step 1.
