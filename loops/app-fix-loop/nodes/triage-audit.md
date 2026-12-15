# triage: quick audit

Read when the piece has no open issues and no list: the audit checks find them, on the pages the ask names (every
page of the app when it names none).

1. **The checks**: the ones the ask's focus names, else `ui`, `interaction` and `logic` (the UI check then queues the
   `a11y` and `responsive` checks too), each as [audit checks](../../../loop-kit/app/references/audit-checks.md)
   says, with `R/<piece>` as the run folder of every command.
2. **The cache copy** of each page first:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" cache-export <appId> <pageId> --run "R/<piece>"`.
3. **The check agents and the browser checks**, as audit checks § The check agent says: each device check queued with
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" queue add --run "R/<piece>" --kind <kind> --page <pageId> --page-name "<Page>" --app <appId> --platform web --note "widths 1440,375; path <path>; group <g>; start <n>"`,
   test runners started as the [test-and-fix stage](../../../loop-kit/nodes/stages/test-and-fix.md) § On a WEB app
   says, up to `browsers` from the start proof, each result awaited in the background with
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" queue await <id> --wait 3600`.
4. Each check writes its issues in `R/<piece>/issues/`; back to [triage](triage.md) step 4, which merges them.

A design to compare with is read from the design store
([design store](../../../loop-kit/app/references/design-store.md)); a page with no design spec is judged by the
checks that need none.
