# finish

**Job.** This piece's part of the finish: the review's lines for the closing summary, and the browser closed. The
front door finishes the run from these lines.

## Do

1. Read this piece's proofs in `R/<piece>/proofs/` and the scope's calls for it in `R/scope.json` (a config review or
   tickets step skipped there says why).
2. Write `R/<piece>/summary.md` with these seven lines and nothing else before them (a review's summary is this
   shape, not [piece lines](../../../loop-kit/nodes/front-door/piece-lines.md)' first line and lists), each from a
   proof, none from memory:

   ```text
   Review of <app name>
   Config review: <verdict> · <P0> P0 · <P1> P1 · <path of its report>      (or: not run: <reason>)
   Experience: <critical> critical · <high> high · <minor> minor · <nitpick> nitpick · <path of the critic's report>
   Passes: auth <ran | not run: reason> · notifications <ran | not reached> · addresses <n leads> · coverage <complete | incomplete: n items>
   Design: <n> of <pages> pages compared with a design (<n> at both widths)      (or: no design)
   Tickets: <n> written (RUN/tickets/) · <n> comments · <n> already filed · <n> declined      (or: not written: --no-tickets)
   Next: /ua:repair-loop <app name> with the critic's report; the config review's P0 and P1 through /ua:app-config-review's fix offer[; /ua:review-loop <app name> as <second role>].
   ```

   The bracketed part is there only when the brief named a second role (`secondRole` in its proof).

   Then `## For the PRD` and `## For the ticket`, each `nothing`: a review changes no PRD and writes back to no
   ticket.
3. **The test records.** When the brief allowed deleting them, delete each record the explorer named under "data
   you created", one by one, by name. Otherwise leave them.
4. Close the browser, on every exit path:
   `node "${CLAUDE_PLUGIN_ROOT}/skills/app-verify/scripts/browser.mjs" RUN/browser close`.
5. Write the proof `R/<piece>/proofs/finish.json`.

## Done when

```json
{ "summary": "<full path of R/<piece>/summary.md>", "report": "<full path of RUN/report.md>", "browserClosed": true }
```

`report` is null when the run stopped before the report.

## If it fails

- A step's proof is missing because the run stopped: say that line as `not run (the run stopped)`, never as done.

## Know this

- The seven lines are the review's summary, in this shape and nothing else; the front door says them once, in the
  closing summary, so do not say them here too.
- On a stopped run the front door's finish runs this step for a piece that got past its brief, so the browser is
  closed on every exit path.
- The addresses count is the leads `node "${CLAUDE_PLUGIN_ROOT}/loops/app-design-critic-loop/scripts/coverage.mjs" slugs --run RUN` lists.

## Do not

- Do not write a line from memory, or leave out a `## For` heading.
- Do not delete the test records unless the brief allowed it, each one by name.
