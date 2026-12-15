<!-- loop-kit's copy of skills/native-loops/loop-test-data/SKILL.md, kept the same until every loop reads this one. -->

# Native test data

A slow page is often slow only with many rows. Test with the biggest real record, or seed one big enough, and list everything you make. UnifyApps Headless and manifest rules are in [shared rules](../../rules/rules.md#unifyapps-headless-ownership); `ua` below is UnifyApps Headless's own CLI, `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs"`.

| Situation | Read | Acceptance |
| --- | --- | --- |
| A record to test with; target rows (default 100) | [Find the record](references/find-record.md) | Key value and live row counts per object reported, sample size stated |
| The biggest record is below the target | [Seed](references/seed.md) | Triggers checked; live read-back count equals the rows file; manifest written; every row a test needed live ended in step 7 |
| The person asks to remove the test data | [Cleanup](references/cleanup.md) | Every manifest id read back as gone and marked removed |
| A device check or test run is about to change stored data, or a run ends or resumes | [Undo log](references/undo-log.md) | An entry with the before value was written first; `data-undo.mjs check` exits 0 at the end of the run |

A row that stays is left in a final state the app ignores (ended, closed), never open, live or paused: in a status-driven app a live row is the record the app treats as current, and live use picks it up. A row a test needed open, live or paused is recorded in the manifest as `live` when it is seeded, and [seed](references/seed.md) step 7 ends it (or deletes it) and reads it back `final` before the run finishes; a run that leaves a row `live` is not done. Every row left behind is listed in the report.

Scripts (Node 22, no packages): `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/app/page-row-sources.mjs" --help`, and `data-undo.mjs --help` in the same folder for the undo log.

Used by [loop-route-map](../route-map/route-map.md) row hops, [native-measured-fix](../../../skills/native-loops/native-measured-fix/SKILL.md) seeded saves and `native-audit` ([loop orchestrator](../../rules/stage-runs.md)).
