# plan

**Job.** Draft this piece's tasks for its own plan, in `R/<piece>/tasks.json`: approve saves it; nothing is sent here.

**Do**

1. Write `R/<piece>/tasks.json`, a list of tasks in the shape `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan create` takes, ids `t1`, `t2`, … of
   this piece's own:
   - **An automation a page, a code app or an AI agent calls, that is new:** `t1` kind `automation-shell` (the
     callable with its exact inputs and outputs and a stub body, deployed by its own rule), then `t2` kind
     `automation` (the logic), `dependsOn: ["t1"]`.
   - **Any other automation, new or changed:** one task, kind `automation`.
   - **A connection no one has made:** a `manual` task first, with the steps to make it in the person's words; the
     automation task depends on it.
   - Another piece's work (an object, a called automation) is never a `dependsOn`: a task waits for it through
     `after` (`["p1.t2"]`), or by default until the scope's `dependsOn` pieces are built. Name it in the body by
     its name, and by its id once that piece's build has read it back.
2. Each task has `id`, `title`, `kind`, `entity` (`{ "kind": "automation", "name": "<name>" }`, with `id` when it
   exists), `dependsOn`, `body` and `proof` (Know this).
3. `node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-lint/scripts/task-lint.mjs" R/<piece>/tasks.json --platform WEB`, and fix every blocking line it names.
4. Write `{ "tasks": "R/<piece>/tasks.json", "count": <n> }` to `R/<piece>/proofs/plan.json`.

**Done when.** `tasks.json` holds every task this piece needs, with its own ids only, and the lint names no blocking line.

**If it fails**

- A lint line wrong for this task: change the file so it passes; say why in `design.md` `## Assumptions`.

**Know this**

A body is at least six lines, one string with a newline between lines:

1. `Read: ua cache wf "<name>" --contract` (a new one: `entity context automation --name "<name>" --json`).
   Stop and report if it differs from the design's contract.
2. `Done when:` the trigger, the contract and each step from `design.md` `## Automation`, in its names and types.
3. `Speed:` who waits for it, how often it runs and how many records it reads, or `unknown`.
4. `Test:` each acceptance line and its seed records from `design.md`, word for word, then: "Seed them with
   `mcp__plugin_ua_object__apply_record_edits`, names starting <the prefix>. Run each line as a test run of the
   saved draft (`trigger_workflow_run` with its input; a record trigger takes the seeded record) and read every step
   with `inspect_workflow_run`. Fix and save again until each line holds. List each record you made in `notes` as
   `test record: <objectId> <recordId> <name>`." A shell's line is `Test: none, a stub.`
5. `Never deploy: the deploy is its own task. Never delete a record: the run's cleanup removes the test records.`
   (A shell deploys its stub, as its kind says.)
6. `Read back: open_workflow for the saved code, its version and its inputs; inspect_workflow_run on a test run's last step for the outputs.`

`proof` is the read-back line the builder quotes: "open_workflow shows version <n> with <the steps>".

- A called automation is built and tested before its caller: it is its own piece, and the caller's piece depends on it.
- Objects and fields are another piece's tasks, never this one's. An object piece of this run turns on the
  record-change events of an object a record-change trigger watches, in its own task.

**Do not**

- Add a `deploy` or `record` task: the deploy step adds the deploy, and the automation task seeds its own test
  records.
- Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan propose`, `create` or `start`: the piece's approve does.
- Write a placeholder (TBD, TODO, to be decided, handle errors, similar to, wire it up, fill in) in a body.
