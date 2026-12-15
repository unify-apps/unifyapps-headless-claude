# coverage

**Job.** Make sure the walk covered what it should before any finding is trusted, and send every gap back to the
explorer.

## Do

1. Read `RUN` from `R/<piece>/proofs/brief.json` (`run`).
2. Read every `RUN/pages/*/ledger.md` and `probes.md`, and `RUN/navmap.md`. A gap is any of:
   - a pressable marked untried without a reason;
   - a surface opened but not probed;
   - a page type whose probes are missing.
3. **A gap:** dispatch the explorer again with its prompt in [agents](../references/agents.md) and the exact gaps,
   then dispatch page critics for any page it finished or changed, then step 2 again, until no gap is left. Once it is sent, write `R/waiting.json` as the loop's rules say, before you end the turn.
4. Write the proof `R/<piece>/proofs/coverage.json`.

## Done when

```json
{ "complete": true, "rounds": 0 }
```

`rounds` counts the times the explorer went back.

## If it fails

- A ledger or probe file is missing for a page with `DONE`: that page is a gap; the explorer writes it again.

## Know this

- A surface whose tree matches one already probed elsewhere is only diffed and screenshotted: "same as <path>" in
  its ledger is a reason, not a gap.

## Do not

- Do not mark a gap covered yourself, or write an untried reason the explorer did not give.
- Do not drive the device from the main thread: the explorer does every round.
