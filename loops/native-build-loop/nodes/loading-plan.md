# loading-plan

## Job

A skeleton its own size beside every data region of every page this piece builds or reshapes that reads a
source, planned before the build, whether or not the design has a loading frame.

## Do

1. For each such page, follow native-loading-states' `references/plan.md` § 1 to § 3: find its data regions and
   pick each region's skeleton. The design's loading frame wins when it has one:
   `loading · <Page> · <region>: as the loading frame design/<appId>/screens/<screen>--loading.png`.
2. Write into `R/<piece>/spec.md`:
   - `## Contract`: one line per region,
     `- loading · <Page> · <region>: <skeleton> · box <the region's box> · shown while <source> has neither data nor error`;
   - `## Business rules`, once: `static chrome renders at once; every data region shows a skeleton its own
     size while its source loads; an empty and an error state beside every list and fetched value`;
   - `## Proof`, two lines per page: `<Page> config | get_blocks | a CONTENT Loader gate beside every data region`
     and `<Page> device | test runner, loading check | no blank band, no shift`.
3. Note each page's data regions for the tasks step: the page's one task puts its loading states in after the
   sources it creates (plan.md § 5).
4. Write the proof `R/<piece>/proofs/loading-plan.json`.

## Done when

The proof holds `spec` (the full path of `R/<piece>/spec.md`) and `pages`: one `{ "name", "regions" }` per page
that reads a source, and the spec holds a `loading · <Page> · <region>` line for each region listed.

## If it fails

- A page reads no source: it is not listed, and its task has no loading states.
- A region's box is unknown on the description way: write "the region's box"; the builder sizes the gate to it.

## Know this

- On a phone the loading check records the page opening on a simulator: a blank band, or content that moves
  when the data arrives, is an issue of the loading step.
- Build loading, empty and paging states with the native blocks, as `app-native` says: the builder loads it.
- The gate goes in after the sources in the same task: a gate written before its source has no condition to read.

## Do not

- Put static chrome or the signed-in user's text inside a loading condition.
- Leave the loading states to "after the build".
