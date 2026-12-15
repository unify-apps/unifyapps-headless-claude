# fix

Read from a check step (visual, touch-feedback, loading, data, acceptance, realtime, quality) when it found issues
this piece owns.

## Job

One fix round for those issues, in the shape [fix round](../../../loop-kit/nodes/front-door/fix-round.md) gives
every loop: one fix task per page on this piece's own plan, built by the builder that built the page and read
back. Then the check step that called it runs refresh and itself again.

## Do

1. **The round.** As fix round steps 1 and 2 say: the check's `limit` line counts rounds per page (visual,
   touch-feedback, loading, quality), per issue (data) or per line (acceptance, realtime); an issue past it goes
   to [escalate](escalate.md). The round is `<check>-<n>`.
2. **The fix tasks**, one per page, each with the next free `t<n>` and `dependsOn` the page's last done task:
   - **visual** (`V-`): `node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-visual-check/scripts/fix-brief.mjs" <gaps.json> --page <pageId> --page-name "<Page>" --app <appId> --app-name "<App>" --outline R/cache/<pageId>/outline.json --pass <n> --depends-on <task> --next-id <t> --out R/<piece>/fixes/<round>-<page>.json --md R/<piece>/fixes/<round>-<page>.md`.
   - **touch-feedback** (`T-`): one `page-bind` titled `<Page>: touch feedback (<rules>)`, one body line per
     tappable, `rule · block id and name · the feedback its surface calls for`.
   - **loading** (`L-`): one `page-bind` per page, as native-loading-states' `references/check.md` § The fix task
     says.
   - **data** (`D-`): one `page-bind` titled `<Page>: fixes (<sources>)`, one body line per source,
     `source · what to bind or remove`.
   - **quality** (`Q-`): as `quality.md` step 4 says: the fix task and a new `page-review`.
   - **an acceptance or realtime line** (`A<n>`): the change at the layer the check found (an event, an action,
     a source), with the line, what the simulator showed and the read that found it.
   Every body keeps the build's shape: `Asked:`, `Read:`, the design picture when the look changes, `Done when:`,
   the rules card, `Read back:`.
3. `node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-lint/scripts/task-lint.mjs" R/<piece>/fixes/<round>.json --platform MOBILE`.
4. **Revise, send and record** as fix round steps 3 to 6 say: the tasks file `R/<piece>/fixes/<round>.json`, the
   revise, the send through the steps command, and the done file `R/<piece>/fixes/<round>-done.json`. Then back to
   the check step: refresh, and the check again.

## Done when

Every task of the round is done in the plan with its read-back, and `R/<piece>/fixes/<round>-done.json` names them.

## If it fails

- `plan revise` says the change is too large to absorb (more than two new tasks): revise once per page.
- A task failed: as [builders](../../../loop-kit/nodes/front-door/builders.md) and `build.md` § If it fails say.
- An issue the change cannot reach (a renderer bug in the app itself): leave it out of the task and say why in the
  round's done file; the check names it again and the escalation decides.

## Know this

- The plan sends a fix on a built page back to the builder that built it, with the page it already read.
- The rest of the round (what goes in the tasks file, the revise's refusals) is in fix round.

## Do not

- Edit a page from this session, or send the fix task by hand.
- Fix an issue owned by another piece or by something outside the run: [escalate](escalate.md) asks the person.
