# decide-again

**Job.** Settle only what the look newly exposed, in the same shape as [decide](decide.md). Usually nothing.

## Do

1. Read the look notes in `F/look/`. List each choice a disagreement or a newly seen behaviour opens that the
   decisions ledger does not settle yet.
2. Prune and rank as [decisions](../references/decisions.md) says, then ask in rounds of at most four, the same
   question shape as decide.
3. Keep each answer in `features/<app slug>/decisions.json` as decide step 4 says.
4. A question nobody can answer now becomes an _Open questions_ row with an owner in the PRD, never a guess.
5. Write the proof `R/<piece>/proofs/decide-again.json`.

## Done when

```json
{ "new": 1, "asked": 1, "open": 0 }
```

`{ "new": 0, "asked": 0, "open": 0 }` when the look exposed nothing new.

## If it fails

- The person does not answer: the row is an open question with an owner.

## Know this

- A choice the look made clear by itself (the screen proved it) is yours, with the note as its proof.

## Do not

- Do not ask again what decide or the ledger already settled.
