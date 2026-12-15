# visual

## Job

Each page and state built from the design measured on a pool simulator in the Preview app, and compared with its
spec at ±2 pt. Its open gaps are this step's issues.

## Do

1. Pass `n`: one more than the `pass-*` folders in `R/pixel/<pageId>/`, 1 the first time.
2. Per page and state with a spec
   (`node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-design-spec/scripts/store.mjs" status --app <appId>`),
   from `R/<piece>/pages.json`:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" queue add --run "R" --platform mobile --kind visual-check --pass <n> --page <pageId> --page-name "<Page>" --version draft --app <appId> --endpoint <endpoint> --bundle-id <bundleId> --test-user <user> --sign-in-flow <flow> --solution-dir <solution>`
   (add `--note "state <state>"` for a state's screen). A page with no spec gets no visual check.
3. Serve as [the test runners](refresh-runners.md) say. The runner follows native-visual-check's
   `references/check.md`: `measure.mjs`, then `gap-table.mjs` against the store's spec, tolerance 2.
4. On each result: `R/pixel/<pageId>/pass-<n>/gaps.json`.
5. One issue per page with open gaps (an `off` or `missing` row nobody accepted): id `<piece>:V-<page>`, `page`
   the page's name, owner `<piece>`, what `<k> gaps on <regions>`, evidence the gaps file. A gap the runner
   classed as a renderer bug (`bundle`, `needs platform`): owner `platform`.
6. **Issues.** Each issue this piece owns: a fix round as [fix](fix.md) says, then refresh and this step again
   from step 1. An issue owned by anything else, an issue past the `limit` line the steps command prints for this
   step: [escalate](escalate.md).
7. Write the proof `R/<piece>/proofs/visual.json`.

## Done when

The proof holds `issues` (empty when every page matched) and `pages`: one `{ "id", "pass", "gaps" }` per page,
`gaps` the full path of its last `gaps.json`.

## If it fails

- A request failed for the environment: [the test runners](refresh-runners.md) step 5; it is not a pass.
- No spec reads at all for a page (a picture alone): its request is `visual only`, one side-by-side composite with
  the reference; its issues are marked `GUESS` and still count.

## Know this

- The fix step turns a page's gaps into one page-layout fix task with native-visual-check's `fix-brief.mjs`; keep
  the issue id the same on every pass, so the rounds add up.
- Rows judged `visual` (gradient, shadow, image) stay `unjudged` until the runner's verdict names them.
- When the person asked to see each pass, open its `pass-report.html` for them before the fix round.

## Do not

- Read `gaps.json`, a pass report or a screenshot into this chat beyond the counts.
- Hold a simulator in this session.
