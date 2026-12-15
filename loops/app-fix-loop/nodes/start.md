# start

## Job

This piece's own part of the start: the app's platform and kind, the start check for this loop, a browser that is
signed in, and how many browsers the checks may run at once. The front door's start made `R` and read the solution.

## Do

1. The app is the piece's `target` in `R/scope.json` (or the app of the page it names).
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" platform <appId> --json`: `platform` and `kind`. Not in the
   cache: `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" solution refresh`,
   then once more. `MOBILE`: a mobile app is fixed by the native fix loop. Set this piece's `loop` to
   `native-fix-loop` in `R/scope.json`, write no proof, and run
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --piece <piece>` again: its steps are now the
   native fix loop's.
2. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/adapters/claude-code/preflight/start-check.mjs" run --loop app-fix-loop --run "R/<piece>" --json`.
   Go on at `START ok`; at `START stop: <what> → <step>`, do the step it names, then run it again.
3. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" health --platform web --json`. A missing browser: ask once
   "Install the browser the checks use?" · "Install (Recommended)" · "Not now"; on yes
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" setup --platform web --yes --only browser`. On no, stop the run
   with `R/stop.json`: `{ "why": "<piece>: browser: <what stopped it>" }`.
4. Signed in: `node "${CLAUDE_PLUGIN_ROOT}/skills/app-verify/scripts/browser.mjs" R/<piece>/runners/web-1/browser open-page "https://<host>/p/0/interfaces/<appId>/preview/<path of any page>"`,
   then `node "${CLAUDE_PLUGIN_ROOT}/skills/app-verify/scripts/browser.mjs" R/<piece>/runners/web-1/browser close`.
   A code app opens its engine preview route instead (`https://<host>/agent-api/preview/b/<appId>/main`).
5. `node "${CLAUDE_PLUGIN_ROOT}/skills/web-loops/web-browser/scripts/capacity.mjs" --json`: `browsers` is how many
   test runners the checks may start.
6. The app's PRD, when `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd list`
   names one: `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd get <app> --part prd`
   into `R/<piece>/prd.md`. The tasks step reads it to tell a bug from what the app was built to do; the fix loop
   never changes the PRD.
7. Write the proof `R/<piece>/proofs/start.json`.

## Done when

The proof holds `appId`, `app`, `platform: "WEB"`, `kind` (`no-code` or `code`), `startCheck`, `browsers` (a whole
number) and `signedIn`: the `loadedAt` open-page printed.

## If it fails

- open-page exit 5 (signed out): load `ua:setup` and run its sign-in step, then open again.
- Exit 7 (the tenant would not say its environment): say its line word for word and
  stop the run with `R/stop.json`: `{ "why": "<piece>: sign-in: <what stopped it>" }`.

## Know this

- `R/<piece>/` is this piece's run folder for every `loops` command of its steps (`--run "R/<piece>"`): its issue
  logs, queue results, shots and sweeps live there. The undo log is the run's: every
  `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/run/data-undo.mjs"` call takes `--run "R"`, never `R/<piece>`, so the
  finish's cleanup offer finds every seed record.
- On a code app every page job goes to `ua:code-app-agent`, every browser check opens the engine's preview route,
  and there is no block config: no drift snapshot, no block read-back, no config review.
- The browser is UnifyApps Headless's own, signed in as the person. Nothing types or stores a password.

## Do not

- Run `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" run start`: the front door made `R`.
- Use any other browser tool: not the person's Chrome, not a browser MCP.
