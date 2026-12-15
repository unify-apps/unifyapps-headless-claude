# finish

**Job.** This piece's part of the closing summary. The front door finishes the run, and the new app's plan, from
these lines.

## Do

1. Read the proofs in `R/<piece>/proofs/`, `R/<piece>/settings.json`, `R/<piece>/tickets.json` and
   `R/<piece>/keys.json`.
2. Write `R/<piece>/summary.md` as [piece lines](../../../loop-kit/nodes/front-door/piece-lines.md) says, with its
   first line `scope · <app> · PRD v<n> · done | stopped: <why>`, then:
   - `PRD:` the requirements by priority, the pages, and each open question parked with its owner;
   - `Plan:` the objects, pages, automations and AI agents;
   - `Tickets:` one line each in build order, `<key> · <title> · depends on <keys>`, with its link;
   - `Later:` the could requirements left out;
   - `App:` the new app's id and kind, or `existing`;
   - `Next:` "Start each ticket in a new session, T0 first:" and one `/ua:build-loop <ticket link> <its goal>`
     line per ticket;
   - `## For the PRD`: `nothing: this run wrote PRD v<n> itself`; `## For the ticket`: `nothing`: a scope run writes
     nothing back to the ticket it came from; its tickets are new ones.
3. Write the proof `R/<piece>/proofs/finish.json`.

## Done when

The proof holds `summary`, the full path of `R/<piece>/summary.md`, `tickets`, the number written out, and `appId` (the
new app's id, `existing`, or null when the run stopped before it). The summary has both `## For` headings.

## If it fails

- The run stopped before filing: say each step not reached as `not run (the run stopped)`, and the PRD draft's
  version, so the next run picks it up.

## Know this

- Every count comes from the files in `R/<piece>/`, never from memory.
- A later change to the PRD is a new run of `/ua:scope-loop`: a new version, the tickets nobody started updated,
  a comment on the rest.

## Do not

- Do not build anything, or start a ticket: each ticket is one `/ua:build-loop` run the person starts.
