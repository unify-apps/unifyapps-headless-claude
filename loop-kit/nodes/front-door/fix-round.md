# fix round: one round on a piece's own plan

Read from a piece's `fix` how-to in a build loop, and from its `retry` how-to in a fix loop (where `fix` is the step that
makes the fix). The round has one shape everywhere; the piece's `fix.md` or `retry.md` says only which task it writes.

**Job.** One round for the issues a check step found that this piece owns: fix tasks on the piece's own plan,
built by the builder that built the thing, then the check again.

## Do

1. **What gets a round.** Only issues this piece owns. An issue owned by another piece, by something outside the
   run, or past its limit goes to [escalate](escalate.md) instead. The limit is the `limit` line
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --piece <piece>` prints for the check step:
   `<n>` fix rounds per page, issue or line, then escalate.
2. **The round's name.** `<round>` is `<check step>-<n>` (`prove-1`, `visual-2`), `<n>` one more than that step's
   done files in `R/<piece>/fixes/`. An issue's rounds so far are the done files that name it.
3. **The tasks file.** `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan get <plan> --json`,
   then write `R/<piece>/fixes/<round>.json`: every task of the plan that is not done, as `plan get` gives them,
   and the round's fix task with the next free `t<n>`, as the piece's `fix.md` says.
4. **Revise.**
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan revise <plan> --tasks-file R/<piece>/fixes/<round>.json --impact absorbed --reason "<round>: <issue ids>" --json`.
5. **Send** as [builders](builders.md) says, until every new task is done or failed.
6. **The done file.** `R/<piece>/fixes/<round>-done.json`:
   `{ "issues": ["<id>"], "tasks": ["t7"], "changed": "<one line per task, from its read-back>" }`, with
   `"failed": "<the error>"` for a task that failed. Then back to the check step: it runs its check again.

## Done when

Every task of the round is settled in the plan, and `R/<piece>/fixes/<round>-done.json` names them.

## If it fails

- `plan revise` refuses `absorbed` (a publish pending, a pending task changed, more than two new tasks): copy the
  pending tasks again as `plan get` gives them; still refused, run it with `--impact major`.
- `plan revise` answers "Wait for running tasks to return": this plan's builders still work. Wait for their
  reports, then revise.
- The fix task failed: the done file says so; the check finds the issue again, and the round counts.

## Know this

- A pending task the tasks file leaves out is removed from the plan: copy every one.
- Keep each issue's id as the check wrote it, so its rounds add up.
- A fix never changes an acceptance line, an `expect` or a check to make it pass, never deletes, and never deploys
  or publishes: the piece's deploy or publish step does that, after the check passes.

| Loop | Check steps with rounds | The fix task (its `fix.md`) |
| --- | --- | --- |
| app | visual, browser-checks, data, acceptance, realtime, quality | one per page, or one `app` task for the app shell |
| automation | prove, best-practice, run-once, real-event | one `automation` task holding every issue of the round |
| object | prove, rescan | one task on the object, row set, user or repoint at fault |
| ai-agent | prove | one `ai-agent` task holding every issue of the round |

A loop not in this table (each fix loop) names its check steps and its fix task in its own `fix.md` or `retry.md`.

## Do not

- Fix anything from this session, or send a fix task outside the steps command.
- Start a round past the limit without the person's "One more round".
