<!-- loop-kit's copy of skills/native-loops/loop-preflight/references/start-check.md, kept the same until every loop reads this one. -->
# The start check

Once per run, at kickoff, before the loop's first builder, browser or device step. It proves the run can finish here, so a stale plugin, a lapsed sign-in, a Mac that sleeps, plan mode or test data nobody can reach stops the run before it spends anything. Never mid-run: a builder report that says `fetch failed`, `AUTH_EXPIRED` or an HTTP 5xx goes to [health](health.md).

Every loop gets it, however it started. Once a loop is loaded in the session, typed or loaded by the agent, the UnifyApps Headless guard refuses its first builder, browser or device step until this check has answered `START ok` for that loop, and the refusal names the command. A loop loaded again needs the check again. Work outside a loop is never held.

`C` is `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/adapters/claude-code/preflight/start-check.mjs"`; `--help` lists every option.

1. **Tools.** Load every UnifyApps Headless tool the loop names in one ToolSearch, as `select:` with their exact names. A name that does not load stops the run: tell the person to type `/reload-plugins`, then start the loop again.
2. **The check.** From the solution folder: `C run --loop <loop> --json`. Add `--run <R>` when the loop's run folder already exists; the loops with a data check (below) need it, and name their run folder before this check. Never make a run folder only for this check: the orchestrator's run folder comes later, from `loops run start`. Add `--app <id>` when the run is about one app, and `--minutes <n>` when the run will take more than 4 hours.
3. **Its line.**
   - `START ok`: go on. `START ok, with: …`: say the warning once, in one line, and go on.
   - `START stop: … → <step>`: stop the run. Tell the person the one step in one line. When the step is to load a skill (setup, to sign in again), load it yourself without asking, then run the check again; the person only does what that skill asks of them.
   - `START pending: …`: the [data check](#data), then its line the same way.

## What it checks

| Check | Loops | Stops when | The step |
| --- | --- | --- | --- |
| `version` | all | this session runs an older copy than the one installed | type `/reload-plugins` |
| `permission` | all | plan mode; default mode only warns, since every permission prompt pauses the run | leave plan mode (shift+tab); for a run nobody watches, switch to auto mode (shift+tab) |
| `awake` | all, on a Mac | never: it restarts this session's keep-awake when it stopped, and warns on battery, where a closed lid still sleeps the Mac | plug in and keep the lid open |
| `tenant` | every loop | the folder is not set up, the sign-in expired, or the tenant is down after three tries ([health](health.md)) | the step health names |
| `sign-in` | the same, when no `--app` is given | one read of who is signed in says the sign-in expired, or the tenant does not answer | load the setup skill yourself to sign in again; or wait |
| `data` | `automation-build-loop`, `automation-fix-loop`, `ai-agent-build-loop`, `ai-agent-fix-loop` | the dry call failed | fix the connection or test account it names |

With `--run`, `R/start-check.json` keeps every row, the line, and the data and cannot-prove records.

## Data

Before the plan approval, one dry call proves the test account or connection reaches the data the build will use. It changes nothing the build depends on:

- **An automation:** `mcp__plugin_ua_connection__list_connections` shows each connection the automation will use, there and enabled, and `mcp__plugin_ua_object__get_records` with a limit of 1 reads the object that holds its test records. Both only read.
- **An AI agent:** one `mcp__plugin_ua_agent-builder__send_test_message` ("hello") to the agent's draft; the agent's test history may keep it. A new agent has no draft yet: `mcp__plugin_ua_agent-builder__list_connections` shows the model connection it will use.

Then `C data --run <R> --result ok --what "<the calls>"`, or on a failure `C data --run <R> --result failed --what "<the calls>" --detail "<what failed>"`. It prints the whole check's line again.

## Cannot prove here

When this environment cannot run a check the run needs (a check that needs a device or a browser this laptop cannot run, a test account the tenant does not have), the run does not stop and does not pretend:

1. Keep the untested version saved. Never undo it.
2. Write `R/test-steps.md`: for each check, where to run it, the exact steps, and what passing looks like.
3. `C cannot-prove --run <R> --check <name> --reason "<why>"`, once per check.
4. The closing summary lists each one under `Not checked:` as `<check>: cannot prove here (<reason>); the steps are in test-steps.md`.

An expired sign-in or a tenant that is down is never a reason: the start check stops on those, and they are fixed first.
