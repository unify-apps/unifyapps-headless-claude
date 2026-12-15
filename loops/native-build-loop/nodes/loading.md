# loading

## Job

Every page this piece built or reshaped that reads a source opens on a simulator with a skeleton its own size
beside each data region: no blank band, and nothing that moves when the data arrives.

## Do

1. Pass `n`: one more than the `pass-*` folders in `R/loading/<pageId>/`, 1 the first time.
2. Per page of `R/<piece>/pages.json` with `dataRegions` above 0, once its task (and its loading states) is done:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" queue add --run "R" --platform mobile --kind loading --pass <n> --page <pageId> --page-name "<Page>" --version draft --app <appId> --endpoint <endpoint> --bundle-id <bundleId> --test-user <user> --sign-in-flow <flow>`.
3. Serve as [the test runners](refresh-runners.md) say. The runner follows native-loading-states'
   `references/check.md`: it records the last hop that opens the page fresh, then `loading-check.mjs` on the
   recording into `R/loading/<pageId>/pass-<n>/`.
4. On each result, its footer `loading <Page> pass <n> · <verdict> · blank a · shift b · …`. One issue per page
   with a confirmed `blank` or `shift`: id `<piece>:L-<Page>`, `page` the page's name, owner `<piece>`, `what` each finding with its
   region, evidence `R/loading/<pageId>/pass-<n>/verdicts.json`.
5. **Issues.** Each issue this piece owns: a fix round as [fix](fix.md) says, then refresh and this step again
   from step 1. An issue owned by anything else, an issue past the `limit` line the steps command prints for this
   step: [escalate](escalate.md).
6. Write the proof `R/<piece>/proofs/loading.json`.

## Done when

The proof holds `issues` and `pages`: one `{ "id", "pass", "verdict", "result" }` per page that reads a source,
`verdict` `pass`, `fail` or `not-seen`, `result` the full path of its last pass folder.

## If it fails

- A page that never settles comes back as a failed request with what moves: an issue of that page, with the
  runner's reason as its `what`.
- A request failed for the environment: [the test runners](refresh-runners.md) step 5.

## Know this

- `not-seen` passes: the data was there before the page stood on screen, and the config's skeleton is its proof.
- A loading fix is one task per page, as native-loading-states' `references/check.md` § The fix task says.

## Do not

- Queue a page whose loading states are not built yet: its task is not done.
- Read the recording or the composite into this chat.
