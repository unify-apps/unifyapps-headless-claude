# visual

## Job

Each page and state built from the design measured in a browser at every width that has a spec, and compared
with it at ±2 px. Its open gaps are this step's issues.

## Do

1. Pass `n`: one more than the `pass-*` folders in `R/visual/<pageId>/`, 1 the first time.
2. Per page and state with a spec (`node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-design-spec/scripts/store.mjs" status --app <appId>`),
   from `R/<piece>/pages.json`:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" queue add --run "R" --kind visual-check --pass <n> --page <pageId> --page-name "<Page>" --version draft --app <appId> --platform web --note "widths <the widths with a spec>; path <path>"`
   (add `state <state>` to the note for a state's screen). A page with no spec gets no visual check.
3. Serve: start test runners for the requests just queued, one background `general-purpose` agent each, up to
   `browsers` (the start proof) less this run's runners still at work, each briefed as web-browser's
   `references/runner.md` § The test runner brief says (its index `n`, `R`, the plugin folder, the tenant host).
   Then per request `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" queue await <id> --wait 3600` as a background Bash call.
4. On each result: `R/visual/<pageId>/pass-<n>/<width>/gaps.json` per width. A request that failed for the
   environment (sign-in, the browser) is requeued with `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" queue requeue <id>` and is not a pass.
5. One issue per page with open gaps (an `off` or `missing` row nobody accepted): id `<piece>:V-<page>`,
   `page` the page's name, owner `<piece>`, what `<k> gaps at 1440, <m> at 375 on <regions>`, evidence the gaps files.
6. **Issues.** Each issue this piece owns: a fix round as [fix](fix.md) says, then refresh and this step again
   from step 1. An issue owned by anything else, an issue past the `limit` line the steps command prints for this step: [escalate](escalate.md).
7. Write the proof `R/<piece>/proofs/visual.json`.

## Done when

The proof holds `issues` (empty when every page matched) and `pages`: one `{ "id", "pass", "gaps" }` per page,
`gaps` mapping each width with a spec to the full path of its `gaps.json`.

## If it fails

- A sign-in that ran out stops every test runner: load `ua:setup` to sign in again, then requeue.
- A width the preview does not offer comes back `not checked at <width>`: name it in the issue's evidence.

## Know this

- The fix step turns a page's gaps into one page-layout fix task with native-visual-check's `fix-brief.mjs
  --platform web`; keep the issue id the same on every pass, so the rounds add up.
- Rows judged `visual` (gradient, shadow, image) stay `unjudged` until a verdict names them, as
  web-visual-check's `references/check.md` § 3 says; the test runner judges them.
- When the person asked to see each pass, open its report for them before the fix round.

## Do not

- Read `gaps.json`, a pass report or a screenshot into this chat beyond the counts.
- Compare a width that has no spec: the responsive check covers it.
