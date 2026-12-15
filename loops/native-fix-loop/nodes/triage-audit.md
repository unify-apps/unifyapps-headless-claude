# triage: quick audit

Read when the piece has no open issues and no list: the checks of the native audit find them, on the pages the ask
names (every page of the app when it names none).

1. **The checks**: the ones the ask's focus names, else `ui`, `touch-feedback` and `logic`, each as
   [audit checks](../../../loop-kit/app/references/audit-checks.md) says, with `R/<piece>` as the run folder of every
   command. `a11y` and `responsive` run on WEB apps only: a focus that names them says so and runs the rest.
2. **The cache copy** of each page first:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" cache-export <appId> <pageId> --run "R/<piece>"`.
3. **The check agents and the device checks**, as audit checks § The check agent says: each device check queued with
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" queue add --run "R/<piece>" --kind <kind> --page <pageId> --page-name "<Page>" --app <appId> --note "group <g>; start <n>"`,
   test runners started as [retest](retest.md) step 2 says, each result awaited in the background with
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" queue await <id> --wait 3600`.
4. Each check writes its issues in `R/<piece>/issues/`; back to [triage](triage.md) step 4, which merges them.

A design to compare with is read from the design store
([design store](../../../loop-kit/app/references/design-store.md)); a page with no design spec is judged by the
checks that need none.
