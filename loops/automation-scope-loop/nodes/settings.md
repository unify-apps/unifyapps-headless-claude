# settings

**Job.** Settle the run settings once, with a default for each, so no later step asks them again.

## Do

1. Read `R/intake/brief.md` and this piece's entry in `R/scope.json` (its `name`, `target` and `way`).
2. On a re-run, the PRD's `tracker` line is the default for the tracker question.
3. **One AskUserQuestion**, at most four questions, each with its default first:
   - the name of the set (a slug from it names the PRD, `<slug>`);
   - the tracker's team and project the tickets are for, and who they are assigned to (the person, nobody, or a
     teammate by email): the person types them, since this plugin ships no issue-tracker tools;
   - the environment the first deploy targets (UAT by default);
   - the time zone for schedules.
   Leave out a question the brief or the PRD already answers.
4. Write `R/<piece>/settings.json`: `{ "slug", "name", "tracker": { "team", "project", "assignee" }, "deployTo", "timeZone" }`.
5. Write the proof `R/<piece>/proofs/settings.json`.

## Done when

```json
{ "slug": "order-sync", "asked": 3, "settings": "R/p1/settings.json" }
```

## Know this

- An answer the person gives here holds for the whole run.

## Do not

- Do not ask about the automations themselves here: the PRD rounds ask those.
- Do not write anything on the tenant.
