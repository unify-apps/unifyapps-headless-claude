# tickets

**Job.** Cut the approved PRD and its plan into tickets `/ua:build-loop` builds one at a time, each carrying
everything its build run needs, and check them.

## Do

1. **A re-run keeps ids.** With a PRD version before this one:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd get <app> --part tickets > R/<piece>/previous-tickets.md` and that version's PRD
   (`prd get <app> --version <base>`) into `R/<piece>/previous-prd.md`. A slice that is still the same feature keeps
   its id; a new one takes the next id after every one filed; a dropped slice's id is never reused.
2. **Slice** into `R/<piece>/tickets.json` ([formats](../../../loop-kit/rules/formats.md) § Scope tickets):
   - **T0, the foundation:** the objects more than one slice uses, the roles and access, the navigation, the
     app's look and the test users, with its own `checks` as acceptance lines;
   - **one slice per user-facing feature:** a journey, or requirements a person uses end to end, with its pages
     (at most five), the objects it reads and writes, its automations and AI agents, and the slices it waits for;
   - every must and should requirement in exactly one slice; a could one only when the person asked, else in
     `later`; a slice waits only for what it reads.
3. **Check.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" scope tickets-check R/<piece>/tickets.json --prd R/<piece>/prd.md --json`, with
   `--previous R/<piece>/previous-tickets.md --previous-prd R/<piece>/previous-prd.md` on a re-run. Exit 1 lists
   every problem: fix `tickets.json` and check again. On a re-run its `slices` say which tickets are new, changed,
   unchanged and dropped: keep them in `R/<piece>/slices.json`.
4. Write the proof `R/<piece>/proofs/tickets.json`.

## Done when

```json
{ "tickets": 5, "later": 2, "check": "passed", "slices": { "new": 5, "changed": 0, "unchanged": 0, "dropped": 0 } }
```

## If it fails

- The check keeps refusing a slice: the PRD lacks what it needs; ask the person, or park it as an open question.

## Know this

- Each ticket carries its requirements with their acceptance lines word for word, its pages with their design
  frames, its data, its automations, and the tickets it waits for.
- A code app's ticket says so in its `## Contract`.

## Do not

- Do not file anything or make the app: approve asks first.
- Do not write `R/<piece>/tasks.json`: only approve writes it, for a new app's empty shell.
