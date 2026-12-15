# prd

**Job.** Write the app's PRD in rounds until a builder can work from it without guessing, save every round on the
solution as the app's open draft, and get the person's PRD approval.

## Do

1. **The first draft.** Write `R/<piece>/prd.md` in the [PRD template](../../native-scope-loop/references/prd-template.md)'s
   shape, from `R/<piece>/sources.md` and `R/<piece>/current.md`: every section the sources answer, in their own
   facts; frames and screenshots as `### S<n>` pages with their link; `# App plan` left empty. On a re-run, start
   from `prd get <app> --part prd` and change only what the new words change; ids stay with what they name.
2. **A round**, at most four:
   1. `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd check --file R/<piece>/prd.md --json > R/<piece>/reviews/check-<n>.json`.
   2. One fresh `general-purpose` reviewer with the [PRD reviewer brief](../../native-scope-loop/references/prd-reviewer.md)
      and the draft's path, never the chat, writing `R/<piece>/reviews/round-<n>.md`.
   3. The check's issues (each carries its question) and the reviewer's questions, without the ones the sources
      or earlier answers settle: at most four, in one AskUserQuestion, likeliest answer first. Record each answer
      in `R/<piece>/answers.md`.
   4. Revise `R/<piece>/prd.md` with the answers and the blocking findings.
   5. `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd save <app> --file R/<piece>/prd.md --base <base version, or new> --note "Round <n>" --json`;
      over an open draft add `--record-version <r>` from the last save.
   The rounds end when the check answers `ready` and the reviewer's verdict is `ready`.
3. **After round four** with gaps left: one question, Accept with the gaps as open questions (each with an owner)
   · One more round · Stop.
4. **The PRD approval.** One AskUserQuestion: the outcome in a line, the roles, the journeys, the requirements by
   priority, the pages, the open questions with their owners, and the path `docs/prd/<app>.md`. Options:
   **Approve the PRD** · **Change something** · **Keep it as a draft**. Keep it as a draft: write `R/stop.json`
   (`{ "why": "p1: the person kept the PRD as a draft" }`); the draft stays on the solution for a later run.
5. Write the proof `R/<piece>/proofs/prd.json`.

## Done when

```json
{ "app": "leave-desk", "version": 1, "recordVersion": 3, "rounds": 2, "check": "ready", "review": "ready", "approved": "<their words>" }
```

## If it fails

- `VERSION_CONFLICT`: a teammate saved the draft meanwhile. `prd get <app> --version <n>`, merge their change
  into `R/<piece>/prd.md`, say so, and save again.
- `PRD_BASE_MOVED`: a new version was approved meanwhile. Stop the round and tell the person.

## Know this

- A fact no source gives is a question, or an open question with an owner: nothing is invented.
- The version itself is approved with its plan, at approve. Saving a draft asks nothing: it changes no approved
  version and no app.

## Do not

- Do not ask more than four questions a round, or a question the sources already answer.
- Do not write a page, an object or an automation.
