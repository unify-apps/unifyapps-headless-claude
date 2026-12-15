# refresh

## Job

The cache knows the pages just built, and each page the checks open has its blocks exported for the test
runners. Runs again after every fix round. Every check step after this one starts and briefs its test runners as
`refresh-runners.md` says.

## Do

1. `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache app <appId> --refresh --json`: the new
   pages, with their names.
2. For every page of `R/<piece>/impact.json` (built and retest; with no impact, the pages of
   `R/<piece>/proofs/build.json`):
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" cache-export <appId> <pageId> --run "R"`. A new page takes the id
   its build task reported (`node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan get <plan> --json`).
3. Write `R/<piece>/pages.json`: one `{ "id", "name", "role", "dataRegions" }` per page, `role` `build` or
   `retest`, `dataRegions` the number of its `loading ·` lines in `R/<piece>/spec.md` (0 when it reads no source).
4. Write the proof `R/<piece>/proofs/refresh.json`.

## Done when

The proof holds `refreshed: ["app"]`, `exports`: the full path of each `R/cache/<pageId>` folder, `pages`: the
full path of `R/<piece>/pages.json`, and `"issues": []`.

## If it fails

- A built page is still not in the cache: refresh once more; still missing, name its page id from the plan in
  `pages.json` and say so in the proof's `issues` as `<piece>:cache <Page>`, owner `<piece>`.
- `cache-export` fails on a page: run it once more; the checks cannot measure a page with no export.

## Know this

- The Preview app on the simulator shows the saved draft and runs its data sources for real: nothing is published.
- Every check reads the exports in `R/cache/<pageId>/`, so a check after a fix measures the config just saved: a
  test runner never calls UnifyApps Headless's CLI.

## Do not

- Read the exports into this chat.
