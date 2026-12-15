# prd

**Job.** Write the automations' PRD in rounds until a builder can work from it without guessing, save every round
on the solution, and get the person's PRD approval.

## Do

1. **Read what there is.** `R/intake/brief.md`, `R/<piece>/settings.json`, and
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd get <slug> --json` (an open draft someone else saved is continued only after the person says so).
   On the `extend` way, read each automation with `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache wf <name or id> --contract --deps --json`
   into the PRD's Current state: its trigger, contract, steps, callers and dependents.
2. **A round**, at most four:
   1. Write the draft `R/<piece>/prd-r<n>.md` in the [template](../references/prd-template.md), from the sources'
      own facts. The first draft has `title:` in its frontmatter.
   2. Dispatch one fresh reviewer agent (`general-purpose`) with the [reviewer brief](../references/prd-reviewer.md)
      and the draft's path, never the chat. It writes `R/<piece>/review-r<n>.md`.
   3. Turn its findings and the open sections into at most four questions, in one AskUserQuestion, likeliest
      answer first. Leave out what the sources or earlier answers settle.
   4. Revise the draft, then save it:
      `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd save <slug> --file R/<piece>/prd-r<n>.md --base <b> --json`, `<b>` is `new` for the first PRD,
      else the newest approved version; a later round adds `--record-version <r>` from the last save's answer.
   The round that leaves no must or should requirement open and no blocker ends the PRD.
3. **After round four** with something still open: park each open item as a question with an owner, and ask the
   person to approve the PRD as it is, or stop.
4. **The PRD approval.** One AskUserQuestion: the PRD as a short table (the automations with their triggers, the
   requirements by priority, the systems, the open questions with their owners). Options: **Approve the PRD** ·
   **Change something** · **Keep it as a draft**. Change something: one more round. Keep it as a draft: write
   `R/stop.json` (`{ "why": "p1: the person kept the PRD as a draft" }`). On the yes:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd approve <slug> --version <n> --record-version <r> --json`, with the record version the last
   save answered.
5. Write the proof `R/<piece>/proofs/prd.json`.

## Done when

```json
{ "slug": "order-sync", "version": 1, "recordVersion": 3, "rounds": 2, "file": "R/p1/prd-r2.md", "approved": "<their words>" }
```

`version` is the approved one, from `prd approve`.

## If it fails

- `VERSION_CONFLICT`: a teammate saved the draft meanwhile. Read it with `prd get <slug> --version <n>`, merge
  their change into your draft, say so, and save again.
- `PRD_BASE_MOVED`: a new version was approved meanwhile. Stop the round and tell the person.

## Know this

- The reviewer is this PRD's check. `prd check`, and the `issues` count `prd save` answers, test an app PRD's
  sections: ignore them here.
- Acceptance lines are given-then: the records and input before, the records, outputs and messages after, and how
  each is checked. A line the build loop cannot replay as a test run is a blocker in review.
- Saving a draft asks nothing: it changes no approved version and no automation. Approving the version is the
  person's PRD approval, and it touches no automation either.

## Do not

- Do not invent a fact no source gives: it is a question, or an open question with an owner.
- Do not write an automation, a connection or a deploy.
