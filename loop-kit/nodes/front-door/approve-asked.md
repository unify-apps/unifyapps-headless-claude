# approve: the one question

Read when `"approval": true` is in `R/scope.json` and `R/approval.json` is not there yet: the person asked to see the
plans before anything is built. One question covers every piece, asked before the first plan is saved.

1. **Every piece's reads first.** Do each piece's steps before its approve (`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --piece <piece>` for each,
   pieces that wait included), so the question shows what each read found.
2. **Check each plan.** Write each piece's spec as [approve](approve.md) step 3 says, then
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan propose --file R/<piece>/spec.md --tasks-file R/<piece>/tasks.json --json`. Fix what it refuses;
   never ask before every piece's check passes. A piece that saves no plan (approve step 1) has
   no spec to check.
3. **One AskUserQuestion**, "Start building this?": one line per piece (its loop, its target, what it makes or
   changes, or "saves no plan", what its reads found, what it waits for), the assumptions with `Check this:` lines first, the releases
   each spec names, any question a piece left open, any overlap, then `Checks: not run unless you ask` (or the
   checks asked for; none on a `test` run, whose pieces have no check step). Options: **Start as shown (Recommended)** · **Change something** · **Keep for later**.
   - *Start as shown:* write `R/approval.json` as `{ "yes": "<their answer, in their words>" }`, and the answer to
     each open question where that piece's how-to says.
   - *Change something:* ask for the words, change the brief, `R/scope.json` or a piece's drafts as they say, then
     ask again from step 1.
   - *Keep for later:* nothing is saved. Say the drafts stay in `R` and the command the person typed picks the run up; stop.
4. Go back to [approve](approve.md) step 3 for the first piece that can go. Each later piece's approve finds
   `R/approval.json` and asks nothing.
