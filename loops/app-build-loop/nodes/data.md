# data

## Job

Each data source this piece added or changed, proven twice: by its read-back, and by its calls seen in the
browser on the saved draft. What is wrong with one is this step's issues.

## Do

1. Per page with a new or changed source: `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache ds <pageId> --app-id <appId> --refresh --json`. Each
   source: the automation or object it reads, its inputs, and no input that is a user id, name or email.
2. A callable that writes nothing and that no automation piece of this run builds: run the `data-layer-check`
   workflow (`${CLAUDE_PLUGIN_ROOT}/loop-kit/adapters/claude-code/workflows/data-layer-check.js`), one payload per outcome,
   test ids only. A callable another piece builds is proven by that piece's test runs.
3. In the browser: `node "${CLAUDE_PLUGIN_ROOT}/skills/app-verify/scripts/browser.mjs" <browser folder> open-page "<url from R/<piece>/pages.json>"` in `R/runners/web-data/browser`, wait for
   the data (`node "${CLAUDE_PLUGIN_ROOT}/skills/app-verify/scripts/browser.mjs" <browser folder> wait-for "<text the source fills>" 20000`), then `node "${CLAUDE_PLUGIN_ROOT}/skills/app-verify/scripts/browser.mjs" <browser folder> calls` into
   `R/<piece>/data/<pageId>-calls.json`, then `node "${CLAUDE_PLUGIN_ROOT}/skills/app-verify/scripts/browser.mjs" <browser folder> close`. Each new source is called, and answers.
4. One issue per source at fault, id `<piece>:D-<Page>-<source>`:
   - an identity input, a wrong binding, a call never made: owner `<piece>`;
   - a call that fails inside its automation: owner the piece that builds it, else `automation:<name>`.
5. **Issues.** Each issue this piece owns: a fix round as [fix](fix.md) says, then refresh and this step again
   from step 1. An issue owned by anything else, an issue past the `limit` line the steps command prints for this step: [escalate](escalate.md).
6. Write the proof `R/<piece>/proofs/data.json`.

## Done when

The proof holds `issues` and `sources`: one `{ "page", "name", "inputs", "calls" }` per new or changed source,
`inputs` from the read-back, `calls` the full path of the calls file it shows in; or `notProven` with the reason
and the read-back, in place of `calls`.

## If it fails

- The browser answers `forbidden datasource`: the source stays `notProven: "forbidden datasource on the
  draft"`, with its read-back. The loop never asks to publish to get past it.
- open-page exit 5: load `ua:setup` to sign in again, then step 3 once more.

## Know this

- The preview route runs the saved draft's sources for real, so nothing needs a publish to be checked.
- A code app has no cached sources: its calls are seen in the browser only, on the engine's preview route.

## Do not

- Run a test of an automation that writes: that is its own piece's test run.
- Put a person's details in a payload.
