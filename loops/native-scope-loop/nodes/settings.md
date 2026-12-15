# settings

**Job.** Settle the run settings once, with a default for each, so no later step asks them again.

## Do

1. Read `R/intake/brief.md`, `R/<piece>/sources.md` and this piece's entry in `R/scope.json`.
2. On a re-run, the PRD's `tracker` line is the default for the tracker question.
3. **One AskUserQuestion**, at most four questions, each with its default first:
   - the tracker's team and project the tickets are for (the person types them, since this plugin ships no
     issue-tracker tools);
   - who the tickets are assigned to: the person (by email), nobody, or a teammate by email;
   - a new app's name, when the words give none.
   Leave out a question the brief, the sources or the PRD already answers.
4. Write `R/<piece>/settings.json`: `{ "app", "name", "tracker": { "team", "project", "assignee" } }`.
5. Write the proof `R/<piece>/proofs/settings.json`.

## Done when

```json
{ "app": "leave-desk", "asked": 2, "settings": "R/p1/settings.json" }
```

## Know this

- An answer the person gives here holds for the whole run.

## Do not

- Do not ask about the app's screens or data here: the PRD rounds ask those.
- Do not write anything on the tenant.
