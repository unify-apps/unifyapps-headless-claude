# draft

**Job.** With checks off, one short task and spec: what to build and what it needs from the other pieces.

**Do**

1. Read `R/intake/brief.md`, this piece's entry in `R/scope.json` (its `deploy` call too), and `R/<p>/tasks.json`
   of each object piece in its `dependsOn`: their bodies name each object's id and fields. A changed automation:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache wf "<name>" --contract`.
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" solution context --json`: UAT when `environment` starts with `uat`.
2. Write `R/<piece>/tasks.json` as the example shows, one `automation` task per automation with no tool names in
   its body: `Build:` (its trigger, a call with its inputs and outputs, a record change or a schedule with its time
   zone, and what it does, in the brief's words), `Uses:` (each object by name and id, with its fields),
   `Called by:` (or `nothing in this run`), `Test it yourself:`, the `Deploy:` line on
   UAT with the `deploy` call run (else `Never deploy: the run asks first.`), the never line, `Read back:`.
3. Write `R/<piece>/spec.md` as the example shows: `## Touches` the automation, `## Ready when` the brief's
   done-when lines this piece meets, then `deploy <automation>` when the `deploy` call is run; a change to what
   the person asked is a `Check this:` line under `## Assumptions`.
4. Write `{ "tasks": "R/<piece>/tasks.json", "spec": "R/<piece>/spec.md" }` to `R/<piece>/proofs/draft.json`.

```json
[{ "id": "t1", "title": "Look up order", "kind": "automation", "entity": { "kind": "automation", "name": "Look up order" },
   "dependsOn": [], "proof": "open_workflow shows the saved version with its trigger and steps",
   "body": ["Build: a new automation Look up order, called with orderNumber (text); it returns status, customerName, amount and shippedOn, or status \"not found\".",
     "Uses: Order (OBJ_order): order number, status, amount, shipped on, customer; Customer (OBJ_customer): name.", "Called by: the Order Desk assistant's Look up order tool.",
     "Test it yourself: seed records named ZZ_LOOP_p2_12031015, run the saved draft with a seeded order number and an unknown one, and fix and save until both answer right; list each record in notes as test record: <objectId> <recordId> <name>.", "Deploy: once every test above holds, deploy exactly the version you tested and read back that it is the one live.",
     "Never delete a record: the run's cleanup removes the test records.", "Read back: the saved code, its version and its deployment."] }]
```

```markdown
# Look up order
## Requested outcome
The Order Desk assistant finds an order's status by its number.
## Touches
- automation · Look up order · new
## Contract
- automation · create · Look up order: called with orderNumber; returns status, customerName, amount, shippedOn
## Ready when
- Asked for an order by its number, the automation returns its status.
- deploy Look up order
```

**Done when.** `tasks.json` and `spec.md` are written, and the proof names them.

**If it fails**
- An object piece in `dependsOn` has no `tasks.json` yet: do the `now` line the steps command prints first; never
  guess an object id.

**Know this**

- The automation agent designs, builds, tests and (on UAT) deploys it itself, as one task per automation, even one
  another piece calls: that piece waits until this one is built and deployed. Ask nothing about test recipients.
- A connection: one active, use it; several, the one the ask names or the first, as a `Check this:` line; none, ask.

**Do not**

- Run context, design, plan or the lint, write a placeholder (TBD, TODO, similar to), or propose the plan.
