# finish

**Job.** This piece's own part of the finish: its lines for the closing summary, and what the front door needs
to update the PRD and write back to the ticket, in `R/<piece>/summary.md`, in the shape
[piece lines](../../../loop-kit/nodes/front-door/piece-lines.md) gives.

**Do**

1. Read `R/<piece>/lines.json` and `R/<piece>/proofs/prove.json` when checks ran (else `<passed>/<lines>`
   below is `checks not run`), with the person's `answers`, `R/<piece>/proofs/publish.json` when there is one,
   and this piece's tasks in
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan get <plan> --json`.
2. Write `R/<piece>/summary.md`:

   ```markdown
   agent · <agent> · <passed>/<lines> lines passed, <accepted> accepted · done | stopped: <why>
   - A3.1 pass: "Where is order 1042?" · trace c_88
   - N1 accepted as is: <what differed>
   Exists now: <the agent, with its link>
   Not proven: <each line accepted as is, with its evidence; or none>
   Open: <each line parked or not passed; or none>
   Assumptions: <each Check this: line and each default the run chose; or none>
   Built: instructions (<one line>), tools (<names>), knowledge (<sources>), skills, guardrails
   Agent: draft <version>; published <version> | kept as a draft
   Next: <the next ticket, or /ua:test-loop discover <agent>>

   ## For the PRD
   - <lines new to the PRD with the requirement each serves, lines the build changed; or nothing>

   ## For the ticket
   - <each acceptance line with its verdict and trace id; the draft version and the published one>
   ```

3. Write the proof `R/<piece>/proofs/finish.json`: `{ "summary": "R/<piece>/summary.md" }`.

**Done when** `summary.md` holds every line above and both `## For` headings, each from the run's files.

**If it fails**

- A line has no verdict in the prove proof: the run stopped before it was replayed. List it as open, with
  `not replayed`.

**Know this**

- The front door's finish runs `plan finish` on this piece's plan, updates each changed entity's PRD once from
  the `## For the PRD` part, writes back to the ticket once from `## For the ticket`, and says the closing
  summary from every piece's `summary.md`.
- `<passed>` counts only the lines that passed their replay. A line the person accepted shows as
  `accepted as is`, never as `pass`.

**Do not**

- Finish the plan, save a PRD or write to a tracker here.
- Write a version or a verdict from memory.
