# plan

**Job.** Cut the approved PRD into the agent's parts and the order they are built, one ticket per capability, for
the build loop to build one at a time.

## Do

1. **The approved version.** `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd get <agent> --json`. When its version is not the one the person
   approved (someone edited it after), save the approved draft again with `prd save` before planning.
2. **The tickets**, from the PRD:
   - T0: the empty agent with its model, persona and the instructions skeleton (an agent that exists: T0 is the
     first change it needs, or no T0);
   - then one ticket per capability (a journey, or a group of requirements), each naming the instructions it adds,
     the tools (an automation or app action that exists, or a new automation the automation agent builds first),
     the knowledge it needs, the guardrail it adds, and the acceptance lines it proves, word for word.
3. Write `R/<piece>/tickets.json`: one row per ticket, `{ "key": "T0", "title", "goal", "contract", "acceptance": [], "dependsOn": [] }`,
   in build order. Every must and should requirement is in exactly one ticket.
4. Write the rendered tickets in `R/<piece>/tickets.md`, each ending with "Start with `/ua:build-loop <ticket link>`".
5. Write the proof `R/<piece>/proofs/plan.json`.

## Done when

```json
{ "tickets": 4, "file": "R/p1/tickets.json", "prdVersion": 1, "requirements": { "must": 6, "should": 2, "later": 1 } }
```

## If it fails

- A must or should requirement fits no ticket: add it to the capability it serves, or a new ticket.
- A tool's automation is neither in the solution nor in a ticket: add the ticket that builds it, before the
  ticket that uses it.

## Know this

- A could requirement goes in a ticket only when the person asked for it, else under `Later` in the plan approval.
- The empty agent of a new one is made at approve, after the yes, through a one-task plan: T0 still names it, so
  its ticket says what the build loop adds next.

## Do not

- Do not file a ticket or write anything on the tenant: approve asks first.
