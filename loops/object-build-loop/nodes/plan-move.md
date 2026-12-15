# plan: a move

Read only when the piece's way is `move`: an old object is replaced by a new one. This piece repoints every user of
the old object itself, in its own plan, so nothing waits on another piece.

1. Write `R/<piece>/move.json`:
   `{ "pairs": [{ "old": "<old object id>", "new": "<new object id>" }], "excluded": ["<automation or page id>"] }`.
   The pairs are in the person's order. `excluded` holds each user of an old object the person said to leave on
   it.
2. This piece's tasks: the new object (an `object` task) when it does not exist or changes, and the rows copied
   from the old object (a `record` task, or a batch load as in [plan-big-load](plan-big-load.md)). A pair's
   tasks wait on the pair before it, so the pairs run in the person's order.
3. **The repoints.** Every row of `R/<piece>/dependents.md` that is not excluded is a task of this piece's own plan,
   waiting on the new object's task and its rows:
   - an automation: an `automation` task (`ua:automation-agent`) that points it at the new object and runs one
     draft test run, then a `deploy` task waiting on it, with a `deploy <automation>` line under `## Ready when`
     in `R/<piece>/brief.md`, which approve copies into the piece's spec;
   - a no-code page: a `page-bind` task (`ua:app-agent`) that rebinds its data sources to the new object, its
     entity the page by id with its app;
   - a code app: a `code-app` task (`ua:code-app-agent`) that changes the source that reads the old object.
   Each body names the old and new object ids and the fields each reads or writes, from `R/<piece>/dependents.md`.
4. `rescan` then checks, inside this piece, that nothing outside `excluded` and the Not checked list still uses an
   old object.

The old object is kept: `deletes` runs before `rescan`, so it never removes an old object something may still
use. When the ask wants the old object gone, the brief names that as the next ask, once the rescan is clean.
