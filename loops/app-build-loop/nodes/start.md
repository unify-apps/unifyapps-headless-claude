# start

## Job

This piece's own part of the start: the app's platform and kind, a browser that is signed in, and how many
browsers the checks may run at once. The front door's start made `R` and read the solution.

## Do

1. The app is the piece's `target` in `R/scope.json` (or the app of the page it names). A new app
   (`new:app`, or a page of an app this run makes) has nothing to read yet: its kind is the one the scope
   names (`code` or `no-code`), else [defaults](../../../skills/ua-change/references/defaults.md#apps) § Apps
   decides from the brief: `no-code` when it asks for one in those words, else `code`; go to step 3.
2. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" platform <appId> --json`: `platform` and `kind`. Not in the cache: `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" solution refresh`, then once
   more. `MOBILE`: the scope gave a mobile app to this loop. Write no proof. Set the piece's `loop` to
   `native-build-loop` in `R/scope.json`, give the calls `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --calls`
   asks for, and run `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"` until it prints no problem.
   With checks off (`R/scope.json` has no `"checks": true`), skip steps 3 to 5: nothing opens a browser; the
   proof says `browsers: 0`.
3. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" health --platform web --json`. A missing browser: ask once "Install the browser the checks use?" ·
   "Install (Recommended)" · "Not now"; on yes `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" setup --platform web --yes --only browser`. On no, stop the run
   with `R/stop.json`: `{ "why": "<piece>: browser: <what stopped it>" }`.
4. Signed in: `node "${CLAUDE_PLUGIN_ROOT}/skills/app-verify/scripts/browser.mjs" <browser folder> open-page "https://<host>/p/0/interfaces/<appId>/preview/<path of any page>"` with the
   browser folder `R/runners/web-1/browser`, then `node "${CLAUDE_PLUGIN_ROOT}/skills/app-verify/scripts/browser.mjs" <browser folder> close`. A code app opens its engine preview route
   instead (`https://<host>/agent-api/preview/b/<appId>/main`). Skip it for a new app.
5. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/browser-capacity.mjs" --json`: `browsers` is how many test runners the checks may start.
6. The app's PRD, when `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd list` names one: `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd get <app> --part prd` into `R/<piece>/prd.md`.
   The acceptance lines read it; nothing here changes it.
7. Write the proof `R/<piece>/proofs/start.json`.

## Done when

The proof holds `appId` (or `"new"`), `app`, `platform: "WEB"`, `kind` (`no-code` or `code`), `browsers`
(a whole number) and `signedIn`: the `loadedAt` open-page printed, or `"new app"`.

## If it fails

- open-page exit 5 (signed out): load `ua:setup` and run its sign-in step, then open again.
- Exit 7 (the tenant would not say its environment): say its line word for word
  and stop the run with `R/stop.json`: `{ "why": "<piece>: sign-in: <what stopped it>" }`.
- `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" platform` names any other app type: say its line and stop the same way.

## Know this

- On a code app every page job goes to `ua:code-app-agent`, and every browser check opens the engine's
  preview route. There is no block config: no drift snapshot, no block read-back, no config review.
- The browser is UnifyApps Headless's own, signed in as the person. Nothing types or stores a password.

## Do not

- Run `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" run start`: the front door made `R`.
- Use any other browser tool: not the person's Chrome, not a browser MCP.
