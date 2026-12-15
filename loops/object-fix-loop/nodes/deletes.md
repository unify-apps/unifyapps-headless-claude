# deletes

## Job

The rows or the field this fix must remove, made as the object build loop's
[deletes](../../object-build-loop/nodes/deletes.md) says: each counted with a dry run, asked through the platform's
own delete question, then read back as gone.

## Do

1. The deletes are the `deletes` of `R/<piece>/direct.json` and of this piece's tasks: rows by their keys, or a field.
2. Make them as the object build loop's deletes says, from its step 2: dry runs for the counts, the real calls, one
   question quoting every `CONFIRM_REQUIRED (d_…)` line, then each read back as gone.
3. Write the proof `R/<piece>/proofs/deletes.json`.

## Done when

```json
{ "deleted": [{ "what": "12 repeated rows", "count": 12, "readBack": "0 of 12 found" }], "kept": [] }
```

## If it fails

- The person says no: the rows or the field stay, listed under `kept`; the issue they belong to stays open.

## Know this

- Only the person's own answer to the question unlocks a delete.

## Do not

- Delete what `direct.json` or a task does not name, or ask before the dry runs gave their counts.
