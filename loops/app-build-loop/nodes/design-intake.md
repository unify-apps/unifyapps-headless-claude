# design-intake

Every store command runs from the solution folder.

## Job

Every screen of the design in the solution's design store: one reference picture and one spec per page, state
and width, from whatever the person gave, with no question about a source they already gave. Local files only:
approve shows the rows this step lists.

## Do

1. `node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-design-spec/scripts/store.mjs" status --app <appId>`. Rows approved before, for a source with the same version, are
   reused as they are. No store yet: `node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-design-spec/scripts/store.mjs" init --app <appId> --app-name "<App>" --platform web`,
   with `--widths <design width>,375` only when the design is not drawn at 1440.
2. Match each screen to a page of `R/<piece>/impact.json` (a new page by the name the person gave). A frame,
   screen or picture named for a state (loading, empty, error) is that page's `--state`, never a page.
3. Take each source in, by its kind:
   - **Figma frame** (`…/design/<fileKey>/…?node-id=<a>-<b>` is node `a:b`): native-design-spec's
     `references/board.md` with `R/<piece>/design/<screen>@<width>` as its run folder: `board.mjs init`, then
     one `ua:design-capture` agent per frame, all in one message, each `{ fileKey, nodeId, cacheDir, runDir,
     want, solutionDir, appId, page, platform: "WEB" }`; then `figma-spec.mjs --platform web` and
     `store.mjs add-spec`, as web-design-spec's `references/intake.md` § A Figma frame says. One frame is one
     width: a 1440 and a 375 frame are two captures.
   - **HTML prototype** (a folder, a zip, an `.html`): web-design-spec intake § An HTML prototype, measured
     once per width it lays out at.
   - **Screenshots or PDF pages**: web-design-spec intake § A picture, one picture per width.
4. Crops for the builders, per screen whose spec has more than one region: a non-Figma screen first
   `node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-design-spec/scripts/store.mjs" link-run --app <appId> --page <screen> [--state <state>] --width <design width> --run-dir "<F>"`,
   then `node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-design-spec/scripts/board.mjs" crops --run-dir "<F>" --out "<F>/board/crops"`, `<F>` being
   `R/<piece>/design/<screen>@<design width>`.
5. `node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-design-spec/scripts/store.mjs" status --app <appId>`: every screen has a reference and a spec at each width it has a
   source for. Known inconsistencies (two radii for one card, two greys for one label) go once under
   `design.md`'s own `## Notes`, with the value to build.
6. Add the rows to `R/<piece>/spec.md` under `## For the yes`: one table row per screen, state and width
   (page, source, spec yes or no). A page in scope with no row: `<Page>: no design, checked for breakage only`.
7. Write the proof `R/<piece>/proofs/design-intake.json`.

## Done when

The proof holds `store` (the full path of `design/<appId>`) and `rows`: one `{ "screen", "state", "width",
"reference", "spec" }` per row, `reference` the full path of its picture, `spec` the full path of its spec or
null for a picture alone. `notCompared` lists each `<screen>@375` with no spec.

## If it fails

- Figma rate-limited, or a View seat: ask once for the exports, as native-design-spec's
  `references/figma-exports.md` says, into `design/<appId>/sources/`; go on with `unknown` rows. Call no
  more `ua:design-capture` in this run once one came back rate-limited.
- A pasted picture: ask the person to drop the file into `design/<appId>/sources/`, then add it.
- `board.mjs crops` exits 2 (no regions, or no picture): go on; that screen's tasks cite its reference alone.
- Nothing left to build from: stop the run with `R/stop.json` (`{ "why": "<piece>: design: <what stopped it>" }`),
  saying what could not be read.

## Know this

- WEB specs are CSS px, 1:1 with the frame: no scaling, no grid, no safe top. 375 with no frame of its own has
  no spec by design: the responsive check covers it. A width is never derived from another.
- The design's loading frame wins over the default skeleton (the loading plan names it).
- A value no source gives stays `unknown`, never guessed.

## Do not

- Call a Figma tool, or read a picture, `metadata.xml`, a design context or a prototype page into this chat:
  the capture agent and the scripts read them.
- Run `store.mjs approve`: the build step records the person's yes once they gave it.
