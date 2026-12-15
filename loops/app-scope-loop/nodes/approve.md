# approve

**Job.** The plan approval: show the tickets, and for a new app the empty app and its kind, and get the person's
yes before anything is made or filed. Then approve the PRD version, and for a new app save and start its one-task
plan. An app that exists saves no plan.

## Do

1. **One AskUserQuestion**, "File <n> tickets in <project> and create the empty <code|no-code> app <name>?" (an
   existing app: no app line; a re-run: "File <n> new, update <c>, comment on <d> dropped, leave <u> as they
   are?"). Above it, one line per ticket in build order, `T<n> · <title> · <requirements> · <pages> · waits for <slices>`,
   then the Later list and who the tickets are assigned to. Options: **File them** · **Change something** ·
   **Keep for later**. Change something: change the PRD or `tickets.json` as they say (a PRD change is saved as
   [prd](prd.md) step 5 says, so step 2 approves the new version), then ask again. Keep for
   later: write `R/stop.json` (`{ "why": "p1: the person kept the plan for later" }`); the PRD stays a draft.
2. **Approve the PRD version.**
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd approve <app> --version <n> --record-version <r> --json`, with the record version of the
   draft the person approved.
3. **An app that exists:** write the proof (step 5) with `"plan": null`.
4. **A new app:** read [the empty app](approve-new-app.md) and save and start its one-task plan.
5. Write the proof `R/<piece>/proofs/approve.json`. A new app: then
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release` and its `send` line, as build says.

## Done when

```json
{ "plan": "e_…", "asked": true, "yes": "<their answer, in their words>", "prdVersion": 1, "kind": "code" }
```

An app that exists: `"plan": null, "why": "the app exists, so this piece makes nothing and saves no plan"`.

## If it fails

- `VERSION_CONFLICT` at `prd approve`: a teammate changed the draft after the PRD approval. Show the person what
  changed (`prd get <app> --version <n>` against `R/<piece>/prd.md`) and ask the plan approval again.
- `plan propose` refuses the spec or the task: fix the line it names and run it again; never ask again.

## Know this

- This question is asked every time, whatever `R/scope.json` says about approval: nothing is made or filed
  before it.
- The yes covers the empty app and the filing only: never a page, an object, an automation, a publish or an
  tracker delete.

## Do not

- Do not send the builder yourself: only the `send` line `--release` prints.
- Do not ask the question twice: a proof here means the person already said yes.
