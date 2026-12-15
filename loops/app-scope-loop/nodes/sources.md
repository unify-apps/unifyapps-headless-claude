# sources

**Job.** Gather what the PRD starts from, each with where it came from: the app's PRD as it stands, an existing
app's current state, and the person's words, documents, frames and screenshots.

## Do

1. **The app's PRD.** `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd list --json`. An app with a PRD:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd get <app> --json`; its version is the base of this run. An open draft (`draft` is set) saved by
   someone else: show the person who saved it and when, and ask once: continue it, or start from the approved
   version (that yes discards the draft with `prd discard <app> --version <n> --record-version <r>`).
2. **An app that exists** (the piece's target is `app:<name or id>`):
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" platform <appId> --json`. On MOBILE, say
   "<app> is a MOBILE app: the native scope loop scopes it." and write `R/stop.json` with that line as `why`: the router gave
   it to the wrong piece. On WEB, with no PRD yet, fill
   `R/<piece>/current.md` from `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" entity context app <appId> --json`, `cache nav --app-id <appId>`,
   `cache paths --app-id <appId>`, `cache obj <id>` and `cache wf <id> --contract` per object and automation:
   each page and what it does, each object and its key fields, each automation and what triggers it.
3. **The sources.** Write `R/<piece>/sources.md`: the person's words as typed, then one line per source with where
   it came from.
   - A Google Doc or a Claude doc: read it with the connector the person has; a link no connector reads: ask for
     the text or a file. A Markdown file or a PDF: read it.
   - Figma frames: `mcp__claude_ai_Figma__get_metadata` (or `mcp__figma__get_metadata`) per frame link, for its
     name and size only. Each frame becomes a page with its link, at the width it was drawn.
   - Screenshots: one page each, named from what it shows.
4. Write the proof `R/<piece>/proofs/sources.json`.

## Done when

```json
{ "app": "leave-desk", "base": null, "draft": "none | continued | discarded", "platform": "WEB | new", "sources": 3 }
```

## If it fails

- A link no connector can read: ask once for the text or a file; without it, the source is left out and named
  in the proof.

## Know this

- A new app has no platform yet: it is declared WEB, and build makes it so.
- The app slug is the app's name, lowercase and hyphenated, and names its PRD (`<app>`).

## Do not

- Do not take a screenshot or read a frame's design context: the build run captures the frames it builds.
- Do not change anything of an existing app: its pages, objects and automations are read, never changed.
