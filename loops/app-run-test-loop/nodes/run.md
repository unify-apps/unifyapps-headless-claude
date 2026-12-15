# run

## Job

Run the picked suite or plan through the Test Studio triage loop, and follow it to its last message. One engine:
the run, the polling and every verdict on a red are the triage loop's. Then one HTML page of the run: every case's
result with the triage verdict beside each red, and the app's trend.

## Do

1. **The firing.** `node "${CLAUDE_PLUGIN_ROOT}/skills/app-test-author/scripts/loop.mjs" firing-id` makes the firing id. Its folder is
   `tests/<app slug>/loops/<firing id>/`, and the app's ledger is `tests/<app slug>/loop-ledger.json`, shared
   with the other Test Studio loops.
2. **Run and triage.** Load `ua:app-test-triage-loop` with the Skill tool, with
   `run <suite or plan name> --firing <firing id> for <app URL>`, and `--heal` when the pick proof says `heal`.
   Follow it to its last message. It starts the run, polls it in the foreground, saves the answer of
   `mcp__plugin_ua_app-testing__fetch_run_executions` whole as `<firing>/evidence.json`, writes one ledger row per
   red with its class, route and verdict, groups the reds by root cause in `report.md` and ends with `status.md`;
   with `--heal` it also heals the locator reds and files one ticket per root cause after the person's yes.
3. Its progress lines stand; add nothing between them.
4. **The page.** When the triage loop has ended:
   `node "${CLAUDE_PLUGIN_ROOT}/loops/app-run-test-loop/scripts/report.mjs" --firing tests/<app slug>/loops/<firing id> --ledger tests/<app slug>/loop-ledger.json --app "<app name>" --suite "<suite or plan name>" --url <app URL> --copy ~/Downloads --open --json`.
   It writes `report.html` in the firing folder (one file, nothing loaded from the network: the counts, the trend
   over the last ten runs this loop reported, every case with the step it stopped on and the triage verdict beside
   it, the reds first, a case that flips between runs marked flaky), `summary.json`, one `run-loop` ledger row per
   execution and one for the firing, and a dated copy in Downloads named `<app>-<suite>-TestStudio-<date>.html`,
   then opens the copy.
5. Check the copy shows the totals and every case before handing it over.
6. Write the proof `R/<piece>/proofs/run.json`.

## Done when

```json
{ "firing": "<firing id>", "folder": "<full path of tests/<app slug>/loops/<firing id>>", "status": "<full path of its status.md>", "fallback": false,
  "page": "<full path of report.html>", "copy": "<full path of the copy>", "passed": 20, "failed": 3, "stuck": 1 }
```

`fallback` is true when the triage loop ran in its fallback mode (the reds only). The numbers come from
`summary.json`.

## If it fails

- The triage loop stops before the run starts (a sign-in, a tool missing): write `R/stop.json` as
  `{ "why": "<piece>: <its words>" }`.
- A firing the triage loop ran in fallback mode holds the reds only, and the script refuses it: say so, and that
  the triage loop's `report.md` is the record of that run. In place of `page`, `copy` and the numbers, the proof
  then holds `"page": { "skipped": true, "why": "the triage loop ran in fallback mode: its report.md is the record" }`.

## Know this

- An execution still queued or running after its polls is stuck: the triage loop names it as a platform problem,
  never as failed, and so does the report.
- A run with no red gives one firing row, a report reading "no failures" and the judge's close.
- One run per firing: a re-run is a new firing with its own folder and report.
- No credential or token goes in the page: it shows only names, results, steps, verdicts and reasons.
- The triage loop's `status.md` is the record of what happened to the reds; the page is the record of the run.

## Do not

- Do not end a run early, write, rewrite or approve a case, or change the app or its data to make a case pass.
- Do not call a timeout, a stuck execution or a platform error an app bug: the triage loop decides.
- Do not write the counts from the triage loop's chat lines: read them from `summary.json`.
