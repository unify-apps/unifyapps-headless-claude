# data

## Job

Each data source this piece added or changed, proven twice: by its read-back, and by its data shown on the
simulator in the Preview app, on the saved draft. What is wrong with one is this step's issues.

## Do

1. Per page with a new or changed source:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache ds <pageId> --app-id <appId> --refresh --json`.
   Each source: the automation or object it reads, its inputs, and no input that is a user id, name or email.
2. A callable that writes nothing and that no automation piece of this run builds: run the `data-layer-check`
   workflow (`${CLAUDE_PLUGIN_ROOT}/loop-kit/adapters/claude-code/workflows/data-layer-check.js`), one payload per
   outcome, test ids only. A callable another piece builds is proven by that piece's test runs.
3. On the simulator: the page's touch-feedback or loading result shows its data loaded. When neither ran on the
   page, one `capture` request as [shots](shots.md) step 1 says: a capture waits up to 20 s for the data, and its
   shot shows the source's rows, or names that they never came.
4. One issue per source at fault, id `<piece>:D-<Page>-<source>`:
   - an identity input, a wrong binding, a call never made: owner `<piece>`;
   - a call that fails inside its automation: owner the piece that builds it, else `automation:<name>`.
5. **Issues.** Each issue this piece owns: a fix round as [fix](fix.md) says, then refresh and this step again
   from step 1. An issue owned by anything else, an issue past the `limit` line the steps command prints for this
   step: [escalate](escalate.md).
6. Write the proof `R/<piece>/proofs/data.json`.

## Done when

The proof holds `issues` and `sources`: one `{ "page", "name", "inputs", "shown" }` per new or changed source,
`inputs` from the read-back, `shown` the full path of the result that shows its data; or `notProven` with the
reason and the read-back, in place of `shown`.

## If it fails

- The simulator answers `forbidden datasource`: the source stays
  `notProven: "forbidden datasource on the draft"`, with its read-back and test-run proof. The loop never asks to
  publish to get past it.

## Know this

- The Preview app runs the saved draft's sources for real, so nothing needs a publish to be checked.

## Do not

- Run a test of an automation that writes: that is its own piece's test run.
- Put a person's details in a payload.
