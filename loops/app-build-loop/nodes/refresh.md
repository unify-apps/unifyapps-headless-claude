# refresh

## Job

The cache knows the pages just built, and each page the checks open has its blocks exported and its preview
address written down. Runs again after every fix round.

## Do

1. `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache app <appId> --refresh --json`, `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache nav <appId> --refresh --json` and
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache paths <appId> --refresh --json`: the new pages, menu items and paths.
2. For every page of `R/<piece>/impact.json` (built and retest; with no impact, the pages of
   `R/<piece>/proofs/build.json`), no code app:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" cache-export <appId> <pageId> --run "R"`. A new page takes the id its build task reported
   (`node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan get <plan> --json`).
3. Write `R/<piece>/pages.json`: one `{ "id", "name", "role", "path", "url" }` per page. `path` is the page's
   path from `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache paths <appId>` with real values in its params; `url` is
   `https://<host>/p/0/interfaces/<appId>/preview/<path>`. A code app: `id` null, its `route`, and `url`
   `https://<host>/agent-api/preview/b/<appId>/main<route>`.
4. Write the proof `R/<piece>/proofs/refresh.json`.

## Done when

The proof holds `refreshed: ["app", "nav", "paths"]`, `exports`: the full path of each `R/cache/<pageId>`
folder (an empty list on a code app), `pages`: the full path of `R/<piece>/pages.json`, and `"issues": []`.

## If it fails

- A built page has no path: `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" impact` and the checks would name it `null`. Refresh once more; still none,
  open it by `…/preview/page/<pageId>`.
- A page needs a value to open (a record id): put a test record's id in its path's params, from
  `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache` or the acceptance step's seeded record; never a person's record.

## Know this

- The preview route shows the saved draft and runs its data sources for real: nothing is published.
- Every check reads the exports in `R/cache/<pageId>/`, so a check after a fix measures the config just saved.

## Do not

- Use the page id in place of its path, or the app's published address.
