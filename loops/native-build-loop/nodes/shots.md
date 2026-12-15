# shots

## Job

Once every check passed or was accepted, one sheet per page this piece built or changed, so the person sees the
final draft on a phone: the design first when it was built from one, then the page top to bottom.

## Do

1. Per page built or changed (`role: build` in `R/<piece>/pages.json`):
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" queue add --run "R" --platform mobile --kind capture --side after --page <pageId> --page-name "<Page>" --version draft --app <appId> --endpoint <endpoint> --bundle-id <bundleId> --test-user <user> --sign-in-flow <flow> --note "built"`,
   adding `--regions <the regions a feature added>` on a page that existed.
2. A page built from a design: put the design beside it first,
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" shots add --run "R" --id <pageId> --side design --file <solution>/design/<appId>/screens/<page>.png --page <pageId> --page-name "<Page>"`.
3. Serve as [the test runners](refresh-runners.md) say. The runner shoots the top of the page, then one screen
   down at a time, four shots at most, as [test-and-fix](../../../loop-kit/nodes/stages/test-and-fix.md) § Kind
   `capture` says.
4. When every capture is done or failed:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" shots compose --run "R" --goal build --open`. It writes
   `R/shots/sheets/built-<pageId>.png` per page, `built-overview.png` for two pages or more, and names every shot
   it left out with why.
5. Write the proof `R/<piece>/proofs/shots.json`.

## Done when

The proof holds `sheets`: one `{ "page", "file" }` per page built or changed, `file` the full path of its sheet,
or `{ "page", "why" }` when it has none; `overview`, the full path of `built-overview.png`, or null for one page;
and `"issues": []`.

## If it fails

- A capture failed for the environment:
  `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" queue requeue <id>` once; failed again, that
  page's entry says why.
- A page whose data never loads in 20 s is shot as it stands, and its shot's state says so.

## Know this

- A capture judges nothing and writes no issue; it taps only to navigate, scroll or open a sheet.
- The sheets are for the person: never read them back into this chat.
- A feature that changed no page has no sheet; the summary says so.

## Do not

- Shoot before the last fix: the shots are of the final draft.
