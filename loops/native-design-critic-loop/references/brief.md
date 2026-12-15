# The brief: the critic's one round of questions

Read by the [brief](../nodes/brief.md) step. Anything typed after `/ua:review-loop` (the app, a device, `--pages`, `--flows`, `--page`) already answers its question. Ask the rest at once, then do not ask again until the report:

1. Which app (name or bundle id / package) and which device (`list-devices`; prefer a running one). Never pick a simulator another session holds: `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" status` lists them. If the chosen device is one of the loops' `ua-sim-<nn>` simulators, reserve it with `device-pool reserve --task "app critique" --prefer <udid>` before the first device call, and `release` it after the report, on every exit path.
   - On a physical iPhone, also ask whether a simulator or Android build of the same app exists. Only those can be screen-recorded, which catches flashes, blanks and frame-level timing that stills miss.
2. Test account to use. Credentials go in argent secrets (`{{secret:NAME}}`), never in chat or files.
3. Scope: whole app (default cap 25 pages), named flows, or **single page** (`--page`). A single page is explored and used completely, every sheet and after-action state included, and nothing else is walked.
4. Actions that are off limits. Default: never pay, purchase, delete, send, post, invite, or submit a real form without a yes for that specific action.
   - Also ask whether the app's **core actions** may be performed with harmless test input. The app has not been mapped yet, so do not guess what it does from its name or bundle id: ask in generic terms, e.g. "May I fill and submit forms, send messages, search, add items, or save drafts with test data?". Many surfaces only exist after acting: results, loading, success and error states, item actions, feedback sheets. Without a yes, those surfaces go under "not reached".
5. Optional passes: dark mode, large text, landscape (simulator and emulator only; a physical iPhone has no rotate).

On a physical iPhone, the first device call builds and installs argent's runner app. If screenshots fail with "Developer App Certificate is not trusted", ask the user to trust it under Settings → General → VPN & Device Management (the phone needs internet for that check), then continue. Never fall back to a simulator without asking.
