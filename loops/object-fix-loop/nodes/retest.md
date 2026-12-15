# retest

## Job

Every fix proven on the object: each issue counted again, the field read back as planned, and a writer that was
fixed run once so it writes the right value. What still fails gets a retry, up to the limit the steps command prints.

## Do

1. **Rows:** the same count as reproduce, with the same filter:
   `node "${CLAUDE_PLUGIN_ROOT}/loops/object-build-loop/scripts/object-loop.mjs" count --object <id> --run "R/<piece>" --expect 0 --where <field>=<value> --json`
   must print 0.
2. **A field:** `node "${CLAUDE_PLUGIN_ROOT}/loops/object-build-loop/scripts/object-loop.mjs" diff --object <id> --run "R/<piece>" --planned <field,…> --json`
   shows only the change the fix named, and the dry-run save that was refused now passes.
3. **A writer** fixed by a task: its builder's test run after, as [kinds](../../../loop-kit/nodes/fix/kinds.md)
   § Automation says, writes the value this issue says.
4. **What still fails:** a round as [retry](retry.md) says, then this step again for the issues it touched, up to the
   `limit` line `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --piece <piece>` prints. Past the
   limit, or a cause owned elsewhere: [escalate](escalate.md).
5. Write the proof `R/<piece>/proofs/retest.json`, with each answer in `answers` and only the issues still open in
   `issues`.

## Done when

```json
{ "issues": [], "counts": [{ "issue": "1", "before": 37, "after": 0 }], "diff": "only status gained shipped",
  "answers": [], "rounds": 0 }
```

## If it fails

- The count is above 0 but lower than before: rows the fix did not reach; the retry reads their keys again.

## Know this

- A writer that is not fixed keeps writing wrong values: the count can be 0 today and not tomorrow, so the writer's
  own run is part of the proof.

## Do not

- Change the filter or the expected value to make a count pass.
