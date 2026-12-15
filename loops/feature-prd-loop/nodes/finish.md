# finish

**Job.** Record the firing, close what the look opened, and write this piece's short part of the closing summary.
The front door finishes the run from these lines.

## Do

1. **The run ledger.** Write two rows to JSON files in `F/rows/` and upsert each with
   `node "${CLAUDE_PLUGIN_ROOT}/loops/feature-prd-loop/scripts/feature.mjs" ledger upsert --file features/<app slug>/loop-ledger.json --row @<file>`:
   `executionId: "firing:<firing id>"` with the counts (requirements, edge cases, blast-radius rows by layer,
   decisions by who made them, questions asked, surfaces looked at, facts left unverified), and
   `executionId: "review:<firing id>"` with the review's answer.
2. **Close** every browser the look opened, and remove this session's private folder.
3. Write `R/<piece>/summary.md` as [piece lines](../../../loop-kit/nodes/front-door/piece-lines.md) says, short:
   - first line `prd · <app> · <feature in a few words> · done | blocked: <why>`;
   - one line of counts (`12 requirements, 31 edge cases, 14 entities in the blast radius, 4 decisions yours and 7 mine`);
   - one line each for what needs the person's eye: open questions, unverified facts, an open review finding;
   - the document's absolute path on its own line, then `Next: /ua:plan`;
   - an earlier firing it carried decisions from, by its id;
   - `## For the PRD`: `nothing: this run wrote the feature's PRD itself`; `## For the ticket`: `nothing`.
4. Write the proof `R/<piece>/proofs/finish.json`.

## Done when

The proof holds `summary` (the full path of `R/<piece>/summary.md`), `prd` (the document's absolute path),
`ledger: true` and `browsersClosed: true`. The summary has both `## For` headings.

## If it fails

- A ledger upsert is refused: fix the field it names and run it again; still refused, say so in the summary.

## Know this

- The summary never pastes or quotes the PRD, holds no table, and repeats no progress line: the document holds
  the rest.

## Do not

- Do not write anything on the tenant, post to a tracker, or start `/ua:plan` yourself.
