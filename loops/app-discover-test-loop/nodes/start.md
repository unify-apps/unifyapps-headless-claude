# start

## Job

This piece's own part of the start: the app is a WEB app, its tests folder is named, and this firing has its id
and folder. The front door's start made `R` and read the solution.

## Do

1. The app is the piece's `target` in `R/scope.json`. Run
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" platform <appId> --json`: it answers `platform` and `kind`. An app
   not in the cache, or any other type, stops the run with its one fix (`solution refresh`, or the app is made
   through UnifyApps Headless first): say it and write `R/stop.json` with it.
2. `MOBILE`: the scope gave a mobile app to this loop. A MOBILE app has no test loops: say "This is a MOBILE app. The
   test loops run on WEB apps only." in one line, write `R/stop.json` with it and stop.
3. `<app slug>` is the app's name in lowercase with hyphens; the tests folder is `tests/<app slug>/` in the working
   folder, the same folder the Test Studio loops use for that app.
4. The firing: `node "${CLAUDE_PLUGIN_ROOT}/skills/app-test-author/scripts/loop.mjs" firing-id` makes its id; make its folder
   `tests/<app slug>/loops/<firing id>/`.
5. Write the proof `R/<piece>/proofs/start.json`.

## Done when

```json
{ "platform": "WEB", "kind": "no-code | code", "slug": "<app slug>", "firing": "<firing id>" }
```

## If it fails

- `platform` answers an error after the refresh: say the error in one line and write `R/stop.json` with it.

## Know this

- The contract, the cases and the ledger in `tests/<app slug>/` outlive a run; `loops/<firing id>/` belongs to
  this one. The run's board, log and self-review stay in `R`.
- Without a walk this piece reaches no browser.

## Do not

- Do not read or write Test Studio here, and do not change the app.
