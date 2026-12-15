# decide

**Job.** Settle every choice the feature leaves open: yourself where the app already proves the answer, the person
everywhere else, in ranked rounds.

## Do

1. As [decisions](../references/decisions.md) says: list everything unclear (the unproven targets included), prune
   every item the proof rule answers (a choice the app already answers, consistently, is yours, with the read that
   proves it), and rank so the answer to each question deletes the ones below it. Scope first.
2. **Ask in rounds** of at most four, one AskUserQuestion each. Concrete options, the one you lean to first and
   labelled `(Recommended)` with its proof in the description, and every option naming what it costs in the blast
   radius. The person's own answer is always `Other`.
3. **Over eight questions** left after the prune: the ask is underspecified for clicking through. Write the
   questionnaire instead, one pass, and say so in the PRD's _Open questions_.
4. **Keep each answer** in the app's ledger, `features/<app slug>/decisions.json`, as it arrives, each row with its
   own decision `id` (`d1`, `m1`) and the `askFingerprint` of this ask: write the row to a JSON file in `F/rows/`, then
   `node "${CLAUDE_PLUGIN_ROOT}/loops/feature-prd-loop/scripts/feature.mjs" ledger upsert --file features/<app slug>/decisions.json --row @<file>`.
5. Say one line: `Decide: <m> mine, <y> yours, <q> questions asked.` Then write the proof
   `R/<piece>/proofs/decide.json`.

## Done when

```json
{ "mine": 7, "yours": 4, "asked": 4, "rounds": 1, "questionnaire": false, "ledger": "features/<app slug>/decisions.json" }
```

## If it fails

- The person does not answer a question: it is an _Open questions_ row with an owner, never a default.

## Know this

- A decision already in the ledger is settled: it is never asked again.
- Every row this firing writes carries `loop: "feature-prd-loop"` and the `firingId`.

## Do not

- Do not decide a product choice the app does not already answer: that is the person's. Never your guess in their
  name.
