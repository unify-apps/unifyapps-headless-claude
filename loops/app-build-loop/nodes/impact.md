# impact

## Job

Every page this piece builds, changes or must retest, with why, and a snapshot of each existing page it
changes. Read-only: before the yes nothing changes on the tenant.

## Do

1. For each existing page the piece changes (its `target`, and the pages its scope entry names):
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" entity context page <pageId> --app-id <appId>`, `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache outline <pageId> --app-id <appId>`,
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache ds <pageId> --app-id <appId>` and `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache events <pageId> --app-id <appId>`, then
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" impact page <pageId> --app-id <appId> --change logic`. What must change with it joins this piece
   when it is a page of this app; any other entity is the front door's to add as a piece: say it in chat.
2. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" impact <appId> --page <pageId>` for each page touched (`--module <id>`, `--card <id>` or
   `--template <id>` for a shared module, card or header and footer template). A menu change (a new page's
   menu item, the bar, its style): `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" impact <appId> --nav`, or `--nav-item <id>` for one item. Every page they
   list that this piece does not build is a page to retest.
3. Work in progress: `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" solution context` lists other sessions' work. A page another session is changing
   stops this piece: name the page and the owner in chat, then stop the run with `R/stop.json`: `{ "why": "<piece>: locked: <what stopped it>" }`.
4. A snapshot of each existing page this piece changes (none on a code app):
   `node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-lint/scripts/drift.mjs" snapshot <pageId> --app-id <appId> --out R/<piece>/drift/<pageId>.json`.
5. Write `R/<piece>/impact.json` as the proof's `pages`, say the impact in one line ("Orders uses the header
   module, shared with 7 pages: they are retested too."), then write the proof `R/<piece>/proofs/impact.json`.

## Done when

The proof holds `pages`: one `{ "id", "name", "why", "role" }` per page, `id` null for a page this run makes,
`role` `build` or `retest`, `why` one of: asked, new, uses a module, hosts a card, shows the menu, opens it;
and `drift`: the full path of each snapshot (an empty list on a code app, or when every page is new).

## If it fails

- `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" impact` names a page `null`: the cache has not seen it. `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache app <appId> --refresh --json`
  (and `nav` and `paths` the same way), then again.
- An `unknown` row in `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" impact`: `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" solution refresh` once and ask again; still unknown, read
  that entity live before anything is planned on it.

## Know this

- A page that shows a shared module, card, template or the menu this piece changes is retested, never edited
  here: a change to a shared item is its own task, and every page that shows it is checked again at both widths.
- A finding outside the page root (the menu, a header or footer several pages share) is an app shell finding.
- On a code app `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" impact` reads no routes from a checkout: every page of the app is in scope, as `retest`
  unless this piece builds it.

## Do not

- Snapshot a page this piece only retests, or a page this run makes.
- Write to the tenant.
