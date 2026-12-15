# realtime

A line whose steps save records: read `acceptance-saves.md` before you queue it.

## Job

Each `realtime` line of `R/<piece>/spec.md` proven in two browsers: one does the steps, the other, untouched,
must show the change within its seconds.

## Do

1. Per line `A<n>`, write `R/accept/<piece>/<n>/steps.md` as `acceptance.md` step 1 says, with a `Watch:`
   block (`- device 2 shows <expected> within <n> s`; 10 s when the line gives none) and, when the watcher
   opens another page, `- Watcher: <Page> · <pageId> — <path>; signed in as <the person>`.
2. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" queue add --run "R" --kind realtime --steps R/accept/<piece>/<n>/steps.md --page <the page device 2 watches> --page-name "<Page>" --app <appId> --platform web --note "widths 1440; path <path>"`.
3. Serve as `acceptance.md` step 3 says. The test runner opens a second browser folder,
   `R/runners/web-<n>-writer/browser`, for the steps.
4. On each result, `R/accept/<piece>/<n>/run-<k>/result.md`: fill the `not checked` rows as `acceptance.md`
   step 4 says. A `watch` row shown late is `failed (shown after <s> s)`: its time is what the fix needs.
5. A failed line: its layer and its issue as `acceptance.md` step 5 says, id `<piece>:A<n>`, `line` `A<n>`.
6. **Issues.** Each issue this piece owns: a fix round as [fix](fix.md) says, then refresh and this step again
   from step 1. An issue owned by anything else, an issue past the `limit` line the steps command prints for this step: [escalate](escalate.md).
7. Write the proof `R/<piece>/proofs/realtime.json`.

## Done when

The proof holds `issues` and `lines`: one `{ "id", "result", "verdict" }` per realtime line, as the acceptance
proof, and `byHand`: the lines the person checks themselves, each with why.

## If it fails

- A line whose `Watcher:` or `Signed in as:` names another user fails with that reason: both browsers sign in
  as the person. Move it to `byHand`, with "needs two signed-in users"; it is not an issue.
- A request failed for the environment: `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" queue requeue <id>`; it is not an attempt.

## Know this

- Nothing may touch device 2 after it opens: no click, no reload. The change must show on its own.
- A near-realtime recipe refreshes on a timer: the `Watch:` seconds are the timer plus the call, as the recipe
  says.

## Do not

- Count a line shown after its seconds as passed.
