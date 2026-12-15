# start

## Job

This piece's own part of the start: the agent and its tests folder are named. The front door's start made `R` and
read the solution.

## Do

1. The agent is the piece's `target` in `R/scope.json`.
2. `<agent slug>` is the agent's name in lowercase with hyphens. Its cases live in `tests/<agent slug>/design/` in
   the working folder: `cases.json` (the source of truth), `review.html`, `review-decisions.json` and `cases.md`
   (the approved list).
3. Write the proof `R/<piece>/proofs/start.json`.

## Done when

```json
{ "agent": "<agent name>", "slug": "<agent slug>", "folder": "<full path of tests/<agent slug>/design>" }
```

## If it fails

- A tool that fails the same way twice and stops the run files at once: the hard stop below.

## Know this

- An app's cases are the app discover test loop's; an automation has no test loops. The front door's scope named
  this loop, so the target is an agent.
- During the run, `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals add --run "R" --key <key> --stage <step> --reason "<one line>"`
  records a signal the moment the loop knows (the keys are in [self-review](../../../loop-kit/rules/self-review.md)).
  A tool that fails the same way twice and stops the run files at once with
  `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals finish --run "R" --now --json` (the hard stop), then the
  self-review's steps 2 and 3.

## Do not

- Do not write to the agent or to Evaluation.
