# rescan

**Job.** After a move, once this piece's own repoint tasks are done and proven, find what uses each old object
again: nothing may still read or write it outside `R/<piece>/move.json`'s `excluded` list and the Not checked list.

## Do

1. `node "${CLAUDE_PLUGIN_ROOT}/loops/object-build-loop/scripts/object-loop.mjs" dependents --object <old id> [--object <old id> …] --run "R/<piece>" --after`, with the same `--tag` and `--word`
   flags `uses` ran with. It writes `R/<piece>/dependents-after.json` and `.md`.
2. Each user of an old object that is not in `excluded` is one issue:
   `{ "id": "<piece>-left-<its id>", "owner": "<piece>", "what": "<kind> <name> still reads|writes <old object>", "evidence": "R/<piece>/dependents-after.json" }`.
   When no repoint task of this piece names it (the first scan did not find it), the owner is its target, such as
   `automation:<name>` or `page:<name>`: the person decides.
3. **Issues found:** an issue this piece owns gets a fix round as [fix](fix.md) says (a fix task on the repoint
   task's builder), then this step again from step 1; past the `limit` line the steps command prints for this
   step, or owned by a target no task repoints, it goes to [escalate](escalate.md).

## Done when

The proof, copied from `R/<piece>/dependents-after.json` once no issue is left open:
`{ "issues": [], "dependents": "R/<piece>/dependents-after.json", "notChecked": ["<line>", …], "answers": [ … ] }`,
written to `R/<piece>/proofs/rescan.json`.

## If it fails

- A search failed: it is a Not checked line, as in `uses`.

## Know this

- Every repoint is a task of this piece's own plan (plan-move), so this step runs inside the piece, after `prove`,
  with nothing to wait for.
- An accept at the escalation leaves that user on the old object; the closing summary lists it under Not
  checked.

## Do not

- Repoint anything here, or delete the old object: a repoint goes through a fix round.
