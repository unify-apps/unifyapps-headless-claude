# loading-plan

## Job

A skeleton its own size beside every data region of every page this piece builds or reshapes that reads a
source, planned before the build, whether or not the design has a loading frame.

## Do

1. For each such page, follow native-loading-states' `references/plan.md` § 1 to § 3
   (`${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-loading-states/references/plan.md`): find its data regions and pick each
   region's skeleton. The design's loading frame wins when it has one:
   `loading · <Page> · <region>: as the loading frame design/<appId>/screens/<screen>--loading@<width>.png`.
2. Write into `R/<piece>/spec.md`:
   - `## Contract`: one line per region,
     `- loading · <Page> · <region>: <skeleton> · box <the region's box> · shown while <source> has neither data nor error`;
   - `## Business rules`, once: `static chrome renders at once; every data region shows a skeleton its own
     size while its source loads; an empty and an error state beside every list and fetched value`;
   - `## Proof`, one line per page: `<Page> config | get_blocks | a CONTENT Loader gate beside every data region`.
3. Note each page's data regions for the tasks step: the page's one task puts its loading states in after the
   sources it creates (plan.md § 5).
4. Write the proof `R/<piece>/proofs/loading-plan.json`.

## Done when

The proof holds `spec` (the full path of `R/<piece>/spec.md`) and `pages`: one `{ "name", "regions" }` per
page that reads a source, and the spec holds a `loading · <Page> · <region>` line for each region listed.

## If it fails

- A page reads no source: it is not listed, and its task has no loading states.
- A region's box is unknown on the description way: write "the region's box"; the builder sizes the gate to it.

## Know this

- On WEB there is no loading check in the browser: the page task's read-back is the proof, a
  `CONTENT` Loader gate beside every data region, the gate's box equal to the region's.
- The gate goes in after the sources in the same task: a gate written before its source has no condition to read.

## Do not

- Put static chrome or the signed-in user's text inside a loading condition.
- Leave the loading states to "after the build".
