# prove

**Job.** Prove every acceptance line on the saved draft with a test run on seed records, every step inspected and
the records and outputs read back, and fix what fails in rounds of this step's own, up to the limit the steps command prints.

**Do**

1. For each line `A<n>` in `R/<piece>/design.md` (a drafted piece has none: write it first by [design](design.md)
   steps 1 to 3, from `R/<piece>/spec.md`), write `R/<piece>/accept/<n>/steps.json` (Know this), or keep the one
   the baseline wrote, with the workflowId from `R/<piece>/proofs/build.json`.
2. `node "${CLAUDE_PLUGIN_ROOT}/loops/automation-build-loop/scripts/prove.mjs" --run "R" --piece <piece> --json`, run in the background. It proves every line, 4 at a time, and writes `result.md` and
   `result.json` beside each steps file, and the round's proof, `R/<piece>/proof-prove.json`.
3. A `look` line: read its `result.md`, judge what its `look` names, set its `result` to `pass` or `fail` (a fail
   gets its issue, as the script writes one). A cause in another piece's target (a field the object piece made
   wrong): set the issue's `owner` to that piece's id, or `object:<name>` when no piece of the run owns it.
4. **Issues of this piece:** one round as [fix](fix.md) says, then `node "${CLAUDE_PLUGIN_ROOT}/loops/automation-build-loop/scripts/prove.mjs" --run "R" --piece <piece> --line <n> --json` for each failed line. Rounds
   per line up to the `limit` line `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --piece <piece>`
   prints, counted by the issue's `line`; still failing after the last, ask the person as [escalate](escalate.md)
   says. **An issue owned elsewhere**, or a builder report that names `causeElsewhere`: ask the person as escalate
   says; never fix it unasked.
5. When every line passed or has the person's answer, copy the last `R/<piece>/proof-prove.json` to
   `R/<piece>/proofs/prove.json`, with each answer in `answers` and only the issues still open in `issues`.

**Done when.** One run id and a pass or fail per line, an issue and the person's answer for each line still failing:

```json
{ "lines": [{ "id": "A1", "runId": "<run>", "result": "pass" }, { "id": "A2", "runId": "<run>", "result": "fail" }],
  "issues": [{ "id": "p2-A2", "owner": "p2", "line": "A2", "what": "<the line>", "evidence": "run <id>: output total is 60, not 258" }],
  "answers": [{ "issue": "p2-A2", "answer": "accept", "why": "<the person's words>" }], "rounds": 2 }
```

**If it fails**

- The prove script refuses a steps file: fix what it names, and run it again. A failed line starts a fix round (step 4).

**Know this**

**A steps file**:
```json
{ "line": "A1 Given a Shipped order, when it is saved, then one invoice holds its net total",
  "prefix": "ZZ_LOOP_p2_12021843", "automation": { "id": "<workflowId>", "name": "<name>" },
  "seed": [{ "object": "<objectId>", "records": [{ "name": "ZZ_LOOP_p2_12021843_order_1", "status": "Shipped", "net_total": 200 }] }],
  "trigger": { "input": { "id": "{{seed.0.0.id}}" } },
  "expect": { "status": "COMPLETED", "output": { "<key>": "<value>" },
    "nodes": [{ "name": "<a step that must run>", "status": "COMPLETED" }],
    "records": [{ "object": "<objectId>", "filters": [{ "field": "order", "op": "EQUAL", "values": ["{{seed.0.0.id}}"] }], "count": 1, "fields": { "amount": 200 } }] },
  "look": "<only what no field can say, such as an email's wording>" }
```

- `{{seed.<group>.<record>.id}}` is a seeded record's id; each seed fills every required field. `trigger.input` is
  a callable's inputs or a record trigger's record. The test run starts the saved draft, never the deployed one.
- A send is proven by its step in the run (`nodes`) and its wording (`look`). A long run: set `"waitSeconds"`.
- Exit 0: every line passed; 1: a line failed; 3: a line needs a look. An issue's id is `<piece>-A<n>`, the same
  in every round. Each round seeds fresh records (`_2`, `_3` …); every one stays until the front door's cleanup.

**Do not**

- Seed, start a run or read records yourself, write a proof field the script did not read (but a judged look and
  the answers), or change an `expect` to make a line pass.
- Seed on a customer's record, send to anyone but the test recipient, or delete a test record or ask to: cleanup
  deletes them all with one question at the end of the run.
