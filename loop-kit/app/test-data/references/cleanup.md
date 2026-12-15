<!-- loop-kit's copy of skills/native-loops/loop-test-data/references/cleanup.md, kept the same until every loop reads this one. -->
# Clean up seeded data

Only when the person asks. Deletes follow [shared rules](../../../rules/rules.md#unifyapps-headless-ownership).

Until then every row left behind is in a final state the app ignores (ended, closed), never open, live or paused: [seed](seed.md) step 7 ends every row a test needed live before the run finishes, and every one is listed in the report so the person can ask for this cleanup in one delete question.

0. Restore first: `data-undo.mjs check` must exit 0 ([undo log](undo-log.md)).
1. Delete only ids in the manifest. Never rows you did not make.
2. Brief `ua:fde-agent` with the ids. The delete waits for UnifyApps Headless's own yes/no dialog (`ua-safety`, § For the router).
3. Read back: each id is gone. Mark the manifest entry as removed.
