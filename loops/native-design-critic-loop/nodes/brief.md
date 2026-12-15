# brief

**Job.** Check argent, ask the critic's one round of questions, hold the device, and make the evidence folder
`RUN`, so the walk starts with nothing left to ask.

## Do

1. Read [the critic](../references/critic.md) once, then the piece's entry in `R/scope.json`: its `target` (the
   app, or `bundle-id:<id>`), its `way` and the flags as typed (a device, `--pages`, `--flows`, `--page`).
2. **argent.** When the `argent` command is not installed, say so, write `R/stop.json` as
   `{ "why": "<piece>: argent is not installed" }` and stop: the person installs it, then asks for the review again.
   Read the argent skills for the target, as [the critic](../references/critic.md) says.
3. Ask what is still open in one round, all at once, as [the brief](../references/brief.md) says: one
   AskUserQuestion holds up to four questions, so use as many back to back as the open questions need, and ask
   nothing later. The questions are: the app and the
   device, the account, the scope, the actions off limits and the core actions with test data, the optional
   passes. A flag already answers its question.
4. **The device.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" status` lists the simulators
   another session holds; never pick one. When the device is one of the loops' `ua-sim-<nn>` simulators:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" reserve --task "app critique" --prefer <udid>`
   before the first device call.
5. **The folder.** `RUN` is `./app-critique/<app-slug>-<YYYYMMDD-HHMM>/`, inside the folder Claude Code runs in.
   Write the answers to `RUN/brief.md`, naming the secret, never the credentials. Layout:
   [capture](../references/capture.md).
6. Write the proof `R/<piece>/proofs/brief.json`.

## Done when

```json
{ "run": "<full path of RUN>", "app": "<name or bundle id>", "device": "<udid>", "platform": "ios | android",
  "reserved": true, "coreActions": true }
```

`reserved` is true only for a loops simulator this step reserved.

## If it fails

- Screenshots fail with "Developer App Certificate is not trusted" on a physical iPhone: ask the person to trust it,
  as the brief says, then go on. Never fall back to a simulator without asking.
- Every simulator is held by another session: say so, and ask for another device once.

## Know this

- Only one agent drives a device at a time: the explorer, from the next step on.
- The yes for core actions with test data is the only yes the walk works under; the approve step names it.

## Do not

- Do not ask a second round of questions; the report is the next thing the person reads.
- Do not put a credential in chat, a file or a brief: they go in argent secrets (`{{secret:NAME}}`).
