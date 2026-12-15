# cases

## Job

The approved cases this piece hands on, the app's URL, and `cases.md` holding exactly them. Nothing is approved
here.

## Do

1. Read `tests/<app slug>/design/cases.json`. No file, or no case `approved`: say "No approved cases for <app>. Run
   `/ua:test-loop discover <app>` first." and write `R/stop.json` as `{ "why": "<piece>: no approved cases" }`.
2. Name the cases still `pending` or with `changes` requested, in one line: they are left out.
3. **The app URL.** The deployed app's URL, or its platform screen URL, from the ask (`for <URL>`),
   `tests/<app slug>/design/cases.json` (`app.url`), or one question (AskUserQuestion) with those two as its options.
   Asked only here, after step 1 found an approved case.
4. Rewrite the case source so it holds exactly the approved cases:
   `node "${CLAUDE_PLUGIN_ROOT}/loops/app-discover-test-loop/scripts/cases.mjs" render --cases tests/<app slug>/design/cases.json --out tests/<app slug>/design/cases.md --app "<app name>" --url <app URL> --json`.
5. Write the proof `R/<piece>/proofs/cases.json`.

## Done when

```json
{ "approved": 12, "leftOut": ["ORD-014"], "url": "<app URL>", "casesFile": "<full path of tests/<app slug>/design/cases.md>" }
```

## If it fails

- `render` exits 1 (a file it cannot read): say its message in one line and write `R/stop.json` with it.

## Know this

- A case's `source` names the PRD's `R<n>` and `A<n>.<m>` ids. When a step or an expected result is unclear, read
  those lines with `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd get <app slug> --part prd --json`; the PRD is read only.
- `cases.md` is a local file in the tests folder: writing it changes nothing on the tenant.

## Do not

- Do not approve, write or change a case: a case with no approval goes back to `/ua:test-loop discover <app>`.
