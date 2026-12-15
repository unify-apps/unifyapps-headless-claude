# finish

**Job.** Close the run once: the finish gate and the plans, each changed thing's PRD, the ticket's comment, the
closing summary from every piece's lines, said to the person, then the self-review.

## Do

1. **The finish gate.** First `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/test-data.mjs" --run "R" --offer-cleanup`: it logs the builders' test rows and offers each one to
   the person, and its `say` line goes at the end of the summary. A `restore` line is a value a check changed on a
   real record: put it back now by [cleanup](cleanup.md) (no delete, so no question). Then `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" run finish --run "R"`. It refuses
   while a piece's step has no proof, a plan has work left, or a check asked for has no result: do each thing it
   names, then run it again. On a stopped `audit` run, before this gate, do the `nodes/finish.md` of each piece with a `brief` proof and no `finish` proof (its browser or device is freed there).
2. **The plans.** For each plan in `R/board.json` `plans` (each piece's; a piece that saved no plan has none):
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan finish <plan> --json`. A run the person stopped:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan finish <plan> --user-requested --reason "<their words>" --json`.
3. **PRDs, once per run** (not on a `test` or `audit` run, whose pieces never change a PRD). Each piece's `R/<piece>/summary.md` ([piece lines](piece-lines.md)) has `## For the PRD`: what changed for its thing's
   PRD. For each app, AI agent or automation with a PRD (`node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd list --json`), gather those lines from every
   piece and follow [PRD use](../../rules/prd-use.md) § Keeping it
   current after a build: the next version in `R/prd-next-<name>.md`, `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd classify <name> --file …`, then
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd save …`; a minor change approved with no question, a major change asked first. The approved
   version is never rewritten.
4. **The ticket, once per run.** When the run came from a ticket, write ONE comment from every piece's
   `## For the ticket` (what was built, each acceptance line's verdict with its run id) to `R/ticket-comment.md`.
   This plugin ships no issue-tracker tools, so nothing is sent: the closing summary names the file for the person
   to paste on <KEY>, and, on a `build` or `fix` run that finished, says to move the ticket to its done status. A run
   of another goal, or one that ends parked or stopped, only names the comment. On a `scope`, `test` or `audit` run,
   skip this step: no comment.
5. **The closing summary** `R/summary.md`: the first line
   `<goal> · <the brief's goal> · <n> pieces · finished | parked | stopped`, `<goal>` your front door's, as in
   [start](start.md) (`build · …` for a build; on a `test` or `audit` run, no first line: each piece's lines alone); then each piece's lines from
   `R/<piece>/summary.md` (its two `## For` parts aside), as they wrote them; the table
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" entity link --refs '<json list of {kind, id, name, appId?, status?}>' --json` returns for everything the
   run built; each deploy and publish; every `Check this:` line of each `R/<piece>/spec.md`, word for word, when approve asked
   nothing; what the person accepted or parked; each PRD version; the ticket comment's file;
   a ticket comment that asked an agent to do something else; `Checks: not run, as none was asked` when `R/scope.json`
   has no `"checks": true` (`Checks: each fix retested, no more asked` on a `fix` run; no Checks line on a `scope`,
   `test` or `audit` run, whose pieces have no check step); `Next:`, which offers the checks ("say check it", never on a `scope`, `test` or `audit` run), on a `build` run for each app it built or changed `/ua:test-loop discover <app>` (`--walk` once the app is published) and then `/ua:test-loop build <app>`, which saves the approved cases in Test Studio to run again after each change, and each `"later"` entry of `R/scope.json` as `/ua:<loop> <its ask>` (`chat`: the line to say it in
   chat); and last the `say` line of step 1. Say it to the person now, with its links: they read the result first.
6. **The self-review**, after the summary here (not before it), in the same turn. Follow
   [self-review](../../rules/self-review.md) § At the end of the
   run with `R`, add its last line (`Loop review: …`) to `R/summary.md`, and say that one line.

## Done when

The gate passed, every plan of the run is finished, and `R/summary.md` ends with its `Loop review: …` line.

## If it fails

- `plan finish` says a loop run has not passed its finish gate: run step 1 again and do what it names.
- `plan finish` says the plan has unfinished tasks: the gate let it through only if the person stopped the run; use
  the stopped run's call.
- `PRD_MAJOR_CHANGE` or `PRD_BASE_MOVED`: PRD use step 5.

## Know this

- A run handed to another loop built nothing: step 1 passes it at once (it must, or that loop's own plan cannot
  finish in this session); skip steps 2 to 4; the summary is one line, `handed to ua:<loop>: <why>` (`<why>` alone when the loop is `chat`), and the
  self-review still runs, so a router miss is counted.
- A run with no ticket skips step 4. A piece's loop never writes a PRD or the ticket itself: that is this step.
- The ticket comment is only written to a file: nothing reaches the ticket unless the person pastes it.

## Do not

- Do not finish the plan before the gate passes, or write the summary from memory: copy each piece's lines.
- Do not put record values, a client's name or a secret in the ticket comment or the self-review.
