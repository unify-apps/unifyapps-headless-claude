# plan

**Job.** Cut the approved PRD into tickets the build loop builds one at a time, in the order they depend on each
other.

## Do

1. **The approved version.** `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd get <slug> --json`. When its version is not the one the person
   approved (someone edited it after), save the approved draft again with `prd save` before planning.
2. **The tickets**, from the PRD:
   - the objects first: one ticket when any object is new or changes, built by the FDE agent through the build loop;
   - a new connection: a manual ticket for the person, since no agent makes one;
   - then one ticket per automation in dependency order, a called automation before its caller, each naming its
     trigger, contract, steps, systems, the acceptance lines it proves word for word, and what it depends on.
3. Write `R/<piece>/tickets.json`: one row per ticket, `{ "key": "T0", "title", "goal", "contract", "acceptance": [], "dependsOn": [] }`,
   in build order. Every must and should requirement is in exactly one ticket.
4. Write the rendered tickets in `R/<piece>/tickets.md`, each ending with "Start with `/ua:build-loop <ticket link>`".
5. Write the proof `R/<piece>/proofs/plan.json`.

## Done when

```json
{ "tickets": 4, "file": "R/p1/tickets.json", "prdVersion": 1, "requirements": { "must": 6, "should": 2, "later": 1 } }
```

## If it fails

- A must or should requirement fits no ticket: add it to the ticket whose automation serves it, or a new ticket.
- Two automations call each other: say it as a question for the person; never order them by guess.

## Know this

- A ticket's acceptance lines are the PRD's, word for word: the build loop replays them as test runs.
- A could requirement goes in a ticket only when the person asked for it, else under `Later` in the plan approval.

## Do not

- Do not file a ticket or write anything on the tenant: approve asks first.
- Do not write `R/<piece>/tasks.json`: this piece sends no builder.
