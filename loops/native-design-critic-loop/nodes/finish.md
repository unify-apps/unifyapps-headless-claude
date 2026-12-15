# finish

**Job.** This piece's part of the finish: the review's lines for the closing summary, the device left as it was
found and released. The front door finishes the run from these lines.

## Do

1. Read this piece's proofs in `R/<piece>/proofs/`.
2. Write `R/<piece>/summary.md` with these lines and nothing else before them (a review's summary is this shape,
   not [piece lines](../../../loop-kit/nodes/front-door/piece-lines.md)' first line and lists), each from a proof,
   none from memory:

   ```text
   Review of <app name> on <device>
   Experience: <critical> critical · <high> high · <minor> minor · <nitpick> nitpick · <path of the report>
   Coverage: <complete | incomplete: n items> · not reached: <surfaces, or none>
   Next: /ua:repair-loop <app name> with the report.
   ```

   Then `## For the PRD` and `## For the ticket`, each `nothing`: a review changes no PRD and writes back to no
   ticket.
3. Reset dark mode, text size and orientation after the optional passes; log out only if the walk logged in.
4. `stop-all-simulator-servers` with `devices: [<udid>]` for the device used only. When the brief reserved it
   (`reserved: true`): `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" release --udid <udid>`, on every exit path.
5. Write the proof `R/<piece>/proofs/finish.json`.

## Done when

```json
{ "summary": "<full path of R/<piece>/summary.md>", "report": "<full path of RUN/report.md>", "released": true }
```

`report` is null when the run stopped before the report; `released` is `"not reserved"` when the brief reserved
no device (a phone, or a simulator outside the pool).

## If it fails

- A step's proof is missing because the run stopped: say that line as `not run (the run stopped)`, never as done;
  still release the device.

## Know this

- The front door says these lines once, in the closing summary; do not say them here too.
- On a stopped run the front door's finish runs this step for a piece that got past its brief, so the device is
  reset and freed on every exit path.

## Do not

- Do not write a line from memory, or leave out a `## For` heading.
- Do not stop the servers of a device another session holds.
