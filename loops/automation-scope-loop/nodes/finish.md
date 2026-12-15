# finish

**Job.** This piece's part of the closing summary. The front door finishes the run from these lines.

## Do

1. Read the proofs in `R/<piece>/proofs/`, `R/<piece>/tickets.json` and `R/<piece>/keys.json`.
2. Write `R/<piece>/summary.md` as [piece lines](../../../loop-kit/nodes/front-door/piece-lines.md) says, with its
   first line `scope · <set> · PRD v<n> · done | stopped: <why>`, then:
   - `Automations:` each one with its trigger;
   - `PRD:` the requirements by priority, the systems, and each open question parked with its owner;
   - `Tickets:` one line each in build order, `<key> · <title> · depends on <keys>`, with its link;
   - `Next:` "Start each ticket in a new session, T0 first:" and one `/ua:build-loop <ticket link>` line per ticket;
   - `## For the PRD`: `nothing: this run wrote PRD v<n> itself`; `## For the ticket`: `nothing`: a scope run writes
     nothing back to the ticket it came from; its tickets are new ones.
3. Write the proof `R/<piece>/proofs/finish.json`.

## Done when

The proof holds `summary`, the full path of `R/<piece>/summary.md`, and `tickets`, the number written out. The summary
has both `## For` headings.

## If it fails

- The run stopped before filing: say each step not reached as `not run (the run stopped)`, and the PRD draft's
  version, so the next run picks it up.

## Know this

- Every count comes from the files in `R/<piece>/`, never from memory.

## Do not

- Do not build anything, or start a ticket: each ticket is one `/ua:build-loop` run the person starts.
