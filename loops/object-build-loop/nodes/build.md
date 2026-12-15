# build

**Job.** Have the builders run every task of this piece's own plan, then read back live each object and user they
changed.

## Do

1. The plan id is in `R/<piece>/plan.json`, written by approve. Every task of that plan is this piece's.
2. Send its tasks and read every report as [builders](../../../loop-kit/nodes/front-door/builders.md) says:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release`, then each `send` line it prints.
   The builders work in the background: go on with the next piece that has a step to do, and release again on
   each report, until every task is done or failed.
3. A builder's question goes to the person, as builders.md says. A report that names `causeElsewhere` (the fault
   is in something this piece does not build): [escalate](escalate.md) asks the person whether to fix it; never
   change that thing unasked.
4. Read back live each object a task made or changed: `mcp__plugin_ua_object__get_objects` with
   `{ "objectIds": ["<id>"], "parts": ["fields", "fieldDefinitions", "picklists", "indexes"] }`. A new object's
   id is in its task's result (`node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan get <plan> --json`). A user's value:
   `mcp__plugin_ua_application-builder__get_user_details`.
5. Write the proof `R/<piece>/proofs/build.json`.

## Done when

The proof, copied from the plan and the reads:
`{ "tasks": [{ "id": "t3", "status": "done" }], "readBack": [{ "id": "<object or user id>", "via": "mcp__plugin_ua_object__get_objects" }] }`,
with `"error"` and `"answers"` or its issue on a failed task, written to `R/<piece>/proofs/build.json`.

A piece with no task (the person loads 1 million rows or more into an object that does not change):
`{ "skipped": true, "why": "no task: the person loads the rows" }`.

## If it fails

- A task failed after its two tries. With checks on (`prove` runs): record it with its error and an issue
  `<piece>-<task id>` (what, evidence); `prove` finds it, and its fix round takes it. With checks off: ask the
  person as [escalate](escalate.md) says, and write their answer in this proof's `answers`.
- Sign-in, an unreachable tenant, a builder with no report, every agent busy: as builders.md § If it fails says.

## Know this

- This piece's plan holds only its own tasks; the steps command holds each one until the work it needs is built.
- A change to an object that exists needs no yes of its own: the piece's saved plan covers it.

## Do not

- Write an object, a field or a row yourself, or send a builder by hand: every write is a plan task.
- Answer a builder's question for the person.
- Take a builder's report as the read-back, or write this step's proof before every task is done or failed.
