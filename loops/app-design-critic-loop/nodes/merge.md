# merge

**Job.** Turn every critic's raw findings into one ranked list, one issue per root cause, then prove each critical
and high issue again from its evidence before anyone reads it.

## Do

1. Read `RUN` from `R/<piece>/proofs/brief.json` (`run`).
2. **Merge.** Dispatch one `general-purpose` agent with the merger prompt in [agents](../references/agents.md). It
   groups issues by root-cause key first (the same root problem on five pages is one issue listing five pages),
   judges the `other:` leftovers by hand, calibrates severity against the rubric, not against how sure the critic
   sounded, and gives IDs in final order: `C1…`, `H1…`, `M1…`, `N1…`, in `RUN/merged.md`.
3. **Prove the top issues** (main thread). For every critical and high, re-read the evidence yourself. A behaviour
   already recorded `repro 2/2` stands on its record; re-probe in the browser only the ones at `1/2`, `likely`, or
   never repeated, with `node "${CLAUDE_PLUGIN_ROOT}/skills/app-verify/scripts/browser.mjs" RUN/browser …`.
   Downgrade or drop anything you cannot show in a screenshot, a measurement or a recorded probe, and write each
   change into `RUN/merged.md` with its reason.
4. Write the proof `R/<piece>/proofs/merge.json`.

## Done when

```json
{ "merged": "<full path of RUN/merged.md>", "critical": 0, "high": 0, "minor": 0, "nitpick": 0,
  "reprobed": ["H2"], "downgraded": ["H4"], "dropped": ["C2"] }
```

## If it fails

- The merger's file is missing a heading `scripts/tickets.mjs` reads (`### <ID> · <title>`): dispatch it again
  once with the line that is wrong.
- A re-probe cannot reach the state again (the data is gone, the app changed): the issue keeps its record and
  says `repro 1/2`; it is never raised.

## Know this

- The re-probes run only after `EXPLORE_DONE`, when the explorer no longer drives the browser.
- Alignment is always high; a hover or focus issue with no probe screenshot is dropped.

## Do not

- Do not raise an issue's severity at the proof; only downgrade or drop.
- Do not post the list in chat yet: the report gives it once.
