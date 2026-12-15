# start

## Job

This piece's own part of the start: the app is a WEB app, its tests folder is named, and the run settings are
settled. The front door's start made `R` and read the solution.

## Do

1. The app is the piece's `target` in `R/scope.json`. Run
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" platform <appId> --json`: it answers `platform` and `kind`. An app
   not in the cache, or any other type, stops the run with its one fix (`solution refresh`, or the app is made
   through UnifyApps Headless first): say it and write `R/stop.json` with it.
2. `MOBILE`: the scope gave a mobile app to this loop. A MOBILE app has no test loops: say "This is a MOBILE app. The
   test loops run on WEB apps only." in one line, write `R/stop.json` with it and stop.
3. `<app slug>` is the app's name in lowercase with hyphens; the tests folder is `tests/<app slug>/` in the working
   folder, the same folder every test loop of this app uses.
4. **The run settings**, once, before the first read of the cases (the `settings` approval in
   [approvals](../../../loop-kit/rules/approvals.md)): fill them from the ask, the run's recorded answers,
   `profile.json` and memory. Ask only what is still unresolved, at most four questions, together in one
   AskUserQuestion, the recommended option first and labelled `(Recommended)`. When `profile.json`
   `loop.preApproved` lists `settings`, ask nothing: use those defaults and say so in one line.
5. Write the proof `R/<piece>/proofs/start.json`.

## Done when

```json
{ "platform": "WEB", "kind": "no-code | code", "slug": "<app slug>", "settings": { "asked": ["<question>"], "preapproved": false } }
```

## If it fails

- `platform` answers an error after the refresh: say the error in one line and write `R/stop.json` with it.

## Know this

- No browser opens here: the create loop drives its own browsers and signs its test users in itself.

## Do not

- Do not read or write Test Studio here, and do not change the app.
