# settings

**Job.** Settle the run settings once, with a default for each, so no later step asks them again.

## Do

1. Read `R/intake/brief.md` and this piece's entry in `R/scope.json` (its `name`, `target` and `way`). An agent
   that exists: `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache agent <name or id> --json` for its name and id.
2. On a re-run, the PRD's `tracker` line is the default for the tracker question.
3. **One AskUserQuestion**, at most four questions, each with its default first:
   - the agent's name (a new agent only; its slug names the PRD, `<agent>`);
   - the tracker's team and project the tickets are for, and who they are assigned to (the person, nobody, or a
     teammate by email): the person types them, since this plugin ships no issue-tracker tools;
   - the first channel (platform chat by default);
   - the model, only when the person has a rule for it.
   Leave out a question the brief or the PRD already answers.
4. Write `R/<piece>/settings.json`: `{ "agent", "name", "agentId", "tracker": { "team", "project", "assignee" }, "channel", "model" }`.
5. Write the proof `R/<piece>/proofs/settings.json`.

## Done when

```json
{ "agent": "support-assistant", "asked": 3, "settings": "R/p1/settings.json" }
```

## Know this

- Read the cache first, and the tenant only for what the cache lacks.

## Do not

- Do not ask about the agent's job or conversations here: the PRD rounds ask those.
- Do not write anything on the tenant.
