# design-intake

Every store command runs from the solution folder.

## Job

Every screen of the design in the solution's design store: one reference picture and one spec per page and
state, scaled to the phone, from whatever the person gave, with no question about a source they already gave.
Local files only: approve shows the rows this step lists.

## Do

1. `node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-design-spec/scripts/store.mjs" status --app <appId>`. Rows approved before,
   for a source with the same version, are reused as they are. No store yet:
   `node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-design-spec/scripts/store.mjs" init --app <appId> --app-name "<App>"`
   (a MOBILE store: the phone is 402 pt wide, 4 pt grid, safe top 62).
2. Match each screen to a page of `R/<piece>/impact.json` (a new page by the name the person gave). A frame,
   screen or picture named for a state (loading, empty, error) is that page's `--state`, never a page.
3. Take each source in, by its kind, as native-design-spec's `references/intake.md` says:
   - **Figma frame** (`…/design/<fileKey>/…?node-id=<a>-<b>` is node `a:b`): native-design-spec's
     `references/board.md` with `R/<piece>/design/<screen>` as its run folder: `board.mjs init`, then one
     `ua:design-capture` agent per frame, all in one message, each `{ fileKey, nodeId, cacheDir, runDir, want,
     solutionDir, appId, page }`; for several frames the `design-board` workflow
     (`${CLAUDE_PLUGIN_ROOT}/loop-kit/adapters/claude-code/workflows/design-board.js`).
   - **HTML prototype** (a folder, a zip, an `.html`): intake § An HTML prototype: `store.mjs add-source`,
     `store.mjs serve`, the measuring snippet, then `store.mjs spec-from-measure`. Stop the server after.
   - **Screenshots or PDF pages**: intake § Screenshots: `store.mjs add-source`, then
     `store.mjs spec-from-screenshot`; boxes the person marks add sizes and sampled colours.
4. Each spec scaled by native-design-spec's `references/scaling.md` rule to the device. Read its printed summary
   only: regions, elements, properties by source, `unknown` fonts.
5. Crops for the builders, per screen whose spec has more than one region:
   `node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-design-spec/scripts/store.mjs" link-run --app <appId> --page <screen> [--state <state>] --run-dir "<F>"`,
   then `node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-design-spec/scripts/board.mjs" crops --run-dir "<F>" --out "<F>/board/crops"`,
   `<F>` being `R/<piece>/design/<screen>`.
6. `store.mjs status --app <appId>` again: every screen has a reference and, where its source has numbers, a
   spec. Known inconsistencies (two radii for one card) go once under `design.md`'s own `## Notes`, with the value
   to build.
7. Add the rows to `R/<piece>/spec.md` under `## For the yes`: one table row per screen and state (page, source,
   spec yes or no). A page in scope with no row: `<Page>: no design, checked for breakage only`.
8. Write the proof `R/<piece>/proofs/design-intake.json`.

## Done when

The proof holds `store` (the full path of `design/<appId>`) and `rows`: one `{ "screen", "state", "reference",
"spec" }` per row, `reference` the full path of its picture, `spec` the full path of its spec or null for a
picture alone.

## If it fails

- Figma rate-limited, or a View seat: ask once for the exports, as native-design-spec's
  `references/figma-exports.md` says, into `design/<appId>/sources/`; go on with `unknown` rows. Call no more
  `ua:design-capture` in this run once one came back rate-limited.
- A pasted picture: ask the person to drop the file into `design/<appId>/sources/`, then add it.
- `board.mjs crops` exits 2 (no regions, or no picture): go on; that screen's tasks cite its reference alone.
- Nothing left to build from: stop the run with `R/stop.json` (`{ "why": "<piece>: design: <what stopped it>" }`).

## Know this

- The design's loading frame wins over the default skeleton (the loading plan names it).
- A value no source gives stays `unknown`, never guessed.

## Do not

- Call a Figma tool, or read a picture, `metadata.xml`, a design context or a prototype page into this chat:
  the capture agent and the scripts read them.
- Run `store.mjs approve`: the build step records the person's yes once they gave it.
