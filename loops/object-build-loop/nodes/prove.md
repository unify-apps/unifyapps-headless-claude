# prove

**Job.** Check live each item this piece built, and list what did not pass as issues, so each gets its fix
rounds.

## Do

1. One check per item; each writes its evidence in `R/<piece>/evidence/`:

   | Item | Check | Passes when |
   | --- | --- | --- |
   | An object, new or changed | `node "${CLAUDE_PLUGIN_ROOT}/loops/object-build-loop/scripts/object-loop.mjs" diff --object <id> --run "R/<piece>" --planned <every field the plan changed>` | It shows the planned change and nothing else. A new object has no snapshot, so every field reads as added. |
   | Rows from a file | `node "${CLAUDE_PLUGIN_ROOT}/loops/object-build-loop/scripts/object-loop.mjs" compare --object <id> --source <file> --run "R/<piece>" [--key <column>] [--map "<column>=<field>"]` | "n of n match": the stored count equals the file, every row matches by key, no key repeats. |
   | Rows from the plan's own list | `node "${CLAUDE_PLUGIN_ROOT}/loops/object-build-loop/scripts/object-loop.mjs" compare --object <id> --source R/<piece>/rows/<id>.json --run "R/<piece>"` | The same, against the list saved before the write. |
   | Rows that keep what users added | `node "${CLAUDE_PLUGIN_ROOT}/loops/object-build-loop/scripts/object-loop.mjs" compare … --keep-extra` | Rows only on the tenant are allowed; the rest match by key. |
   | Rows set by a rule | `node "${CLAUDE_PLUGIN_ROOT}/loops/object-build-loop/scripts/object-loop.mjs" count --object <id> --run "R/<piece>" --where <field>=<value> --expect <n or all>` | The rows matching the rule equal the expected count. |
   | A user's value | `mcp__plugin_ua_application-builder__get_user_details`, then `node "${CLAUDE_PLUGIN_ROOT}/loops/object-build-loop/scripts/object-loop.mjs" proof --kind user --id <user id> --name <user> --status pass --line "<property> = <value>" --run "R/<piece>"` (`--status fail` when it differs) | The value reads back as planned. |

2. Each check that did not pass, and each task `build` recorded as failed, is one issue:
   `{ "id": "<piece>-<object or user id>-<check>", "owner": "<piece>", "what": "<what differs>", "evidence": "<its file>" }`.
   The same item and check keep the same id in every round, so the rounds count.
3. Write one line per item in `R/<piece>/evidence.md`: the item, pass or what failed, and the evidence's own line
   ("40 of 40 match").
4. **Issues found:** one fix round as [fix](fix.md) says, then this step again from step 1, until no issue is left;
   an issue past the `limit` line the steps command prints for this step, or owned by something this piece does
   not build, goes to [escalate](escalate.md).

## Done when

The proof, once no issue is left open: `{ "issues": [], "evidence": ["R/<piece>/evidence/<file>.json", …], "answers": [ … ] }`,
`answers` the person's for each issue they accepted or parked, written to `R/<piece>/proofs/prove.json`.

A piece with nothing built (its `build` was skipped): `{ "skipped": true, "why": "nothing built" }`.

## If it fails

- A check stops with an error rather than a mismatch (a tool timed out): run it once more. A tool that is down:
  an issue owned by `object:<object name>`, which goes to the person.
- Over 100,000 stored rows, `compare` checks the count only. Say so in an issue owned by `object:<object name>`:
  the person accepts it, or not.
- Rows the batch-load task loaded: the issue is this piece's, and its fix round goes to that task's builder.

## Know this

- A repeated column read as `Email (2)` is paired with the field it went into: `--map "Email (2)=work_email"`.
- A check needs no test records. One you add anyway is logged first:
  `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/run/data-undo.mjs" add --run "R" …`, so the
  cleanup the finish offers undoes it.

## Do not

- Change anything to make a check pass: a fix goes through a fix round.
- Leave a failed check out of the issues, or call an item proven from a builder's report.
