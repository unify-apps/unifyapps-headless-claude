# touch-feedback

## Job

Every tappable of every page this piece built or reshaped shows the person something under the finger, read from
its config and seen on a simulator. A tappable that does not is this step's issue.

## Do

1. Per page of `R/<piece>/pages.json` with `role: build`, the config side, as
   [touch feedback](../../../loop-kit/nodes/stages/audit-touch-feedback.md) § Config says:
   `node "${CLAUDE_PLUGIN_ROOT}/skills/app-page-quality/scripts/page-audit.mjs" <pageId> --app-id <appId> --json`
   (keep U1, U7 and X2), then every tappable from
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache outline <pageId> --app-id <appId>` and
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache events <pageId> --app-id <appId>`, into
   `R/touch-feedback/<pageId>/tappables.json`, each judged against its surface.
2. The device side, one request per page:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" queue add --run "R" --platform mobile --kind touch-feedback --page <pageId> --page-name "<Page>" --version draft --app <appId> --issues R/touch-feedback/<pageId>/tappables.json --endpoint <endpoint> --bundle-id <bundleId> --test-user <user> --sign-in-flow <flow>`.
3. Serve as [the test runners](refresh-runners.md) say. Per tappable the runner presses, holds and shoots, and
   slides off a tap that navigates or writes, so nothing runs.
4. One issue per page with findings: id `<piece>:T-<Page>`, `page` the page's name, owner `<piece>`, `what` one line per tappable
   (`rule · block id and name · the feedback its surface calls for`), from the config findings and every
   `unchanged` pair; evidence `R/touch-feedback/<pageId>/`.
5. **Issues.** Each issue this piece owns: a fix round as [fix](fix.md) says, then refresh and this step again
   from step 1. An issue owned by anything else, an issue past the `limit` line the steps command prints for this
   step: [escalate](escalate.md).
6. Write the proof `R/<piece>/proofs/touch-feedback.json`.

## Done when

The proof holds `issues` and `pages`: one `{ "id", "tappables", "changed", "result" }` per page, `result` the full
path of its result folder; a tappable not on screen is named `not reached` with why.

## If it fails

- A request failed for the environment: [the test runners](refresh-runners.md) step 5.
- A tappable the runner could not reach (behind a sheet, below a long list): it stays `not reached`, named in the
  proof; it is not an issue.

## Know this

- A white or flat card or row wants a highlight, a coloured tile opacity 0.6, a solid call to action scale 0.96,
  a link opacity 0.5; `androidRipple: false` on all. A Card or row that must show feedback becomes a Pressable.
- A button that calls a source or submits binds its `appearance.loading`; a chain that writes shows a notification.

## Do not

- Tap a control that writes: the runner slides off before it lets go.
- Read the shots into this chat.
