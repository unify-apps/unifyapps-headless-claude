# approve

**Job.** Save this piece's own plan from its drafted tasks, and start it, whatever this piece waits for: its tasks
wait in `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release` until each piece it depends on is built. Nothing is asked, unless the person asked to see the plans first
(`"approval": true` in `R/scope.json`): then one question covers every piece, before the first plan is saved.

## Do

1. **A piece that saves no plan.** When the `approve` node of
   `${CLAUDE_PLUGIN_ROOT}/loops/<the piece's loop>/graph.json` has a `skip` sentence that holds for this piece (a
   review, audit or scope piece changes nothing; a fix piece whose issues were all parked), or the piece's tasks step
   already wrote this proof as skipped, write the proof `R/<piece>/proofs/approve.json` as `{ "skipped": true, "why": "<that sentence>" }`
   and go on to the piece's next step: no spec, no `plan propose`, no `run plan`, no release, no question.
2. **When approval is on** and `R/approval.json` is not there yet: ask the one question first, as
   [the one question](approve-asked.md) says. With `R/approval.json` there, the person already said yes.
3. **Write the piece's spec** (a piece whose `draft` or `tasks` step wrote it has it already: keep it as it is)
   `R/<piece>/spec.md` in the shape of
   [the short spec](../../../skills/ua-change/references/short-spec-template.md): the title and
   `## Requested outcome` from the brief's goal, for this piece; `## Touches`, the piece's target (`new` for one
   this run makes); `## Contract`, one line per task in `R/<piece>/tasks.json`, keeping every `app look`, `job`,
   `design`, `state` and `loading` line the piece's steps already wrote there, word for word, every look line first
   (the plan refuses a new page with no job line); `## Ready when`, the brief's done-when lines this piece meets,
   then each `deploy <automation>` line of the piece's `R/<piece>/design.md` or `brief.md` § Ready when (an
   automation piece, or an object move that repoints automations), and one `publish <name>` line per publish task; `## Assumptions` from the brief and the piece, with every `Check this:`
   line of its `design.md` or `spec.md` word for word.
4. **A question the piece left open** (a test user to run as, a data rule its reads could not settle), with
   approval off: one AskUserQuestion now; write the answer where the piece's how-to says.
5. **Save and start the plan.** `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan propose --file R/<piece>/spec.md --tasks-file R/<piece>/tasks.json --go --json`.
   Write its `planId` into `R/<piece>/plan.json` as `{ "plan": "<planId>" }`, then
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" run plan --run "R" --plan <planId>`.
6. With approval off, say in one line what the plan builds (the piece's loop, its target, what it makes or changes),
   each deploy and publish, every `Check this:` line word for word, any overlap, and `Checks: not run unless you
   ask` (`Checks: each fix is retested; more only if you ask` when your front door's goal is `fix`).
7. Write the proof `R/<piece>/proofs/approve.json`. Then, before anything else (another piece's approve too):
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release` and every `send` line it prints, as [builders](builders.md) says, its builders in the
   background. Only then the next piece's approve.

## Done when

```json
{ "plan": "e_…", "asked": false, "why": "approval skipped: the person did not ask to review the plan" }
```

A piece that saves no plan writes step 1's `skipped` proof instead. When the person asked to see the plans:
`"asked": true, "yes": "<their answer, in their words>"`, from
`R/approval.json`, which a piece's deploy step may pass to `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan revise --release-yes`.

## If it fails

- `plan propose` refuses the spec or a task: fix the line it names and run it again; never ask before it passes.
- `--go` fails: say the real error in one line, fix it, and run `--go` again. Do not ask again.
- An `overlaps` entry: another person's running plan changes the same thing. Say it in the step 6 line.

## Know this

- A saved plan covers its tasks and the deploys its spec names, for every fix round of the piece. It never covers a
  delete (the platform's own `CONFIRM_REQUIRED (d_…)` question), a deploy off a UAT tenant, or an AI agent's
  publish: the piece's loop asks those when it reaches them.
- "Show me the plan before you build" or "ask me first" said after scope: add `"approval": true` to `R/scope.json`;
  the next approve asks the one question for every piece not yet approved.
- Each piece has its own plan, saved as soon as its tasks are written. Its builders go only through
  `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release`, which holds each task until the work it waits for is done, so pieces build side by side.

## Do not

- Do not ask "Start building this?" unless the person asked to see the plans; never skip it when they did, and
  never ask it twice.
- Do not send any builder before the plan starts, or bundle a delete into it.
