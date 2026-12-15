# retest

## Job

Every fix proven on the saved draft: each issue's input run again, then the PRD's other acceptance lines of the
automation and one run of every caller, and the best-practice findings that block. What still fails gets a fix
round, up to the limit the steps command prints.

## Do

1. **The other lines.** For each acceptance line of `R/<piece>/prd.md` no issue covers, one more steps file
   `R/<piece>/accept/<n>/steps.json`, numbered after the issues', in the same shape. For each caller in
   `R/<piece>/proofs/tasks.json` that is an automation, one steps file with that caller's `automation.id` and an
   input of its own. Write each once: a later round keeps them.
2. **Run them all:**
   `node "${CLAUDE_PLUGIN_ROOT}/loops/automation-build-loop/scripts/prove.mjs" --run "R" --piece <piece> --json`,
   as a background command. It writes `accept/<n>/result.md` and the round's `R/<piece>/proof-prove.json`.
3. **Blocking findings.** Once every line passed:
   `node "${CLAUDE_PLUGIN_ROOT}/loops/automation-build-loop/scripts/prove.mjs" --run "R" --piece <piece> --best-practice <workflowId> --json`.
   A `BLOCKING` line of `R/<piece>/best-practice.md` is an issue too; warnings go to the summary.
4. **What still fails.** Each failed line or blocking finding this piece owns: a round as [retry](retry.md) says, then
   step 2 again for the lines the round touched (`--line <n>`), up to the `limit` line
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --piece <piece>` prints. A fix that breaks a
   caller or a line that passed before is a failed line like any other. Past the limit, a cause in an outside
   system, or a caller owned by another piece: [escalate](escalate.md).
5. Write the proof `R/<piece>/proofs/retest.json`: the last `R/<piece>/proof-prove.json`, with each answer in
   `answers`, only the issues still open in `issues`, and the best-practice score.

## Done when

Every line passed, or has the person's answer:

```json
{ "lines": [{ "id": "A1", "runId": "<run>", "result": "pass" }, { "id": "A3", "runId": "<run>", "result": "pass", "caller": "Nightly sync" }],
  "issues": [], "answers": [], "bestPractice": { "score": 92, "blocking": 0 }, "rounds": 1 }
```

## If it fails

- The prove script refuses a steps file: fix what it names, and run it again.
- A line needs a look (exit 3): read its `result.md`, judge what its `look` names, and set it `pass` or `fail`.

## Know this

- The test run starts the saved draft, never the deployed version: the deploy comes after this step.
- A caller here is an automation. A page that calls it is retested by the piece that owns that page, when the run
  has one; else the summary names the page under `Not checked:`.
- A fix never changes an `expect` or a line to make it pass.

## Do not

- Seed, start a run or read records yourself: the script does, and logs every record for the cleanup.
- Deploy here, or start a round past the limit without the person's "One more round".
