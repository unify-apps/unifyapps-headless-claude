# targets

**Job.** Turn the ask into the entities it lands on, each grounded in the read that proves it.

## Do

1. From the ask in `F/run.json` and `F/context.md`, name the objects, pages, automations and roles the feature
   lands on. An ask that says "invoices" is grounded in the invoice object the context read found, by id, not by
   the word.
2. A target you cannot prove is not a target: record it as `unproven`, with what you looked for. It becomes a
   question in decide.
3. **Roles** are the one thing the cache does not hold. When the feature turns on who can see it, read the roles
   live and put them in the file's `roles`; left empty, the ripple records that who sees the feature is unknown.
4. Write `F/targets.json` in the shape [ripple](../references/ripple.md) § What the script reads gives.
5. Say one line: `Targets: <n> proven, <u> unproven.` Then write the proof `R/<piece>/proofs/targets.json`.

## Done when

```json
{ "targets": "<F>/targets.json", "proven": 4, "unproven": 1, "roles": 2 }
```

## If it fails

- No target can be proven: the ask does not name a part of this app. Say so in one line and ask the person once
  which part it is about; never guess.

## Know this

- Each target names the read that proves it. The PRD cites these reads.

## Do not

- Do not count a target the app does not hold, or one only the ask's words suggest.
