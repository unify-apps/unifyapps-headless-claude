# brief

**Job.** Ask the critic's one round of questions, make the evidence folder `RUN`, and open the app signed in once,
so the walk starts with nothing left to ask.

## Do

1. Read [the critic](../references/critic.md) once, then the piece's entry in `R/scope.json`: its `target` (the app,
   or `url:<address>`), its `way` and the flags as typed (`--width`, `--pages`, `--flows`, `--page`,
   `--no-tickets`, `--nitpicks`).
2. Ask what is still open in one round, all at once, as [the brief](../references/brief.md) says: one
   AskUserQuestion holds up to four questions, so use as many back to back as the open questions need, and ask
   nothing later. The questions are: the address, the
   account, the scope, the actions off limits and the core actions with test data, the optional passes, the auth
   pass, the roles, the notifications and the design. A flag already answers its question.
3. **The design.** First `node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-design-spec/scripts/store.mjs" status --app <app id> --json`, as
   the brief's question 9 says. On a new source, run the web design intake once now, before the walk.
4. **The folder.** `RUN` is `./app-critique/<app-slug>-<YYYYMMDD-HHMM>/`, inside the folder Claude Code runs in,
   with `RUN/browser/` as the browser folder. Write the answers to `RUN/brief.md`, naming the account's role,
   never its credentials, and `RUN/design.md` (one row per page and width with a spec). Layout:
   [capture](../references/capture.md).
5. **Signed in once.** `node "${CLAUDE_PLUGIN_ROOT}/skills/app-verify/scripts/browser.mjs" RUN/browser open-page <url>`
   in the main thread, with `--headed` for an app with its own sign-in page, its exit 5 handled as the brief's
   question 2 says. The window stays open for the whole run.
6. Write the proof `R/<piece>/proofs/brief.json`.

## Done when

```json
{ "run": "<full path of RUN>", "url": "<the address reviewed>", "coreActions": true, "authPass": false,
  "secondRole": null, "designRows": 0 }
```

`coreActions` and `authPass` are the person's answers; `secondRole` the second account's role, or null.

## If it fails

- `open-page` exits 3: the browser is not installed. Ask once, then
  `node "${CLAUDE_PLUGIN_ROOT}/skills/app-verify/scripts/browser.mjs" --install` after the person's yes, and step 5
  again. On no, write `R/stop.json` as `{ "why": "<piece>: browser not installed" }`.
- The person names no address: the review is of what users get, never a builder or a draft preview; ask once more,
  then stop with `R/stop.json`.

## Know this

- The yes for core actions with test data is the only yes the walk works under; the approve step names it.
- A second role is a new `/ua:review-loop` run after this one's report, signed in as that role.

## Do not

- Do not ask a second round; the sign-in again after the auth pass is the only later question.
- Do not put a credential in chat, a file or a brief.
