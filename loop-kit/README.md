# loop-kit

What any loop needs, whatever it builds and whichever harness runs it. A piece that names a kind of thing (a page, an
automation, an AI agent, an object) lives in its own loop under `loops/`; a piece that names none lives here, in
layers:

- **the core** (`engine/`, `run/`, `route/`, `preflight/`, with the texts in `rules/`, `nodes/stages/` and `templates/`): any loop,
  any machine, any harness;
- **two packs**: `device/` for a loop that drives a simulator, a phone or a browser on this machine, and `app/` for
  what web and mobile app loops share;
- **one adapter per harness**: `adapters/claude-code/` is the only part that knows Claude Code;
- **`loops.mjs`**, the `loops` command, which wires them all.

| Folder | Holds |
|---|---|
| `engine/` | `lib/graph.mjs` checks a loop's `graph.json` against the contract; `lib/scope.mjs` checks the front door's scope of a run against each piece's graph and orders the pieces, each after what it depends on; `lib/steps.mjs` names, for each piece, its chosen steps in graph order, the steps left out and why, its fix-round limits and its next step, and checks each proof's shape; `lib/release.mjs` names the builder tasks that may go now across every piece's plan; `lib/harness-names.mjs` fills a harness's names into the shared texts |
| `run/` | the run itself: its folder and `board.json` (`runs.mjs`, `board.mjs`), the run log and what it hides (`run-log.mjs`, `redact.mjs`), the self-review signals (`signals.mjs`), the anonymised summary (`share.mjs`), the undo log of test data (`data-undo.mjs`), the finish gate of a graph run (`finish.mjs`), the report pages (`render.mjs`), and what they share (`paths.mjs`, `output.mjs`, `exec.mjs`, `ua-cli.mjs`, `capacity.mjs`) |
| `preflight/` | the checks a run makes before it starts: the start check (`start-check.mjs`, which takes what only a harness knows as `harness`), the tenant check (`health.mjs`), the solution profile (`profile.mjs`), with their texts |
| `route/` | what an ask is about and which loop runs it (`target.mjs`), and an app's platform, MOBILE or WEB (`platform.mjs`) |
| `nodes/fix/` | what every fix loop shares: the `cause` step after reproduce (not a bug, this piece's own thing, or another kind it fixes through that kind's builder) and `kinds.md`, each kind's task, before check and after checks in one place |
| `nodes/front-door/` | the how-tos every front door shares: start, intake, approve, finish and cleanup, scope's two cases (an unknown target, a hand-off), and the ones a piece's steps link (builders, fix round, escalate, piece lines) |
| `rules/` | the rules every run follows: the stage-run rules (`stage-runs.md`), the shared rules, approvals, execution, formats, limits, PRD use, the run log, self-review, ticket sources and which loop runs an ask; and the map of the stage-run loops, their stages and the helpers each uses (`registry.json`) |
| `nodes/stages/` | one note per stage of a stage run: what the stage does, step by step |
| `templates/` | the run report and perf report pages, and the perf report's JSON schema |
| `device/` | the machine check, doctor and setup (`health.mjs`, `doctor-checks.mjs`, `probes.mjs`, `web-probes.mjs`, `setup.mjs`), the app builds on a simulator or phone (`preview.mjs`, `signed-in.mjs`), how many browsers fit (`browser-capacity.mjs`), the device pool (`pool.mjs`, `pool/`, with its texts), run metrics (`metrics.mjs`, `metrics/`), device traps (`references/`), and what they share (`paths.mjs`, `exec.mjs`, `blocks.mjs`) |
| `app/` | the pages a change reaches (`impact.mjs`), issue lists (`issues.mjs`), the same-bug sweep (`sweep.mjs`), the cache copy the checks read (`cache-export.mjs`), the ticket slicing of a scope (`scope.mjs`), the device queue (`queue.mjs`), the shot sheets (`shots.mjs`, `font.mjs`, `png.mjs`), the perf report (`perf.mjs`, `perf/`), page routes and the records a page shows (`page-routes.mjs`, `page-row-sources.mjs`), the design store (`design-store/`), the finish gate of a stage run (`stage-finish.mjs`), and the texts app loops read: audit checks, builder brief and design store (`references/`), test data (`test-data/`), the route map (`route-map/`) and feature recipes (`recipes/`) |
| `adapters/claude-code/` | the session id (`session.mjs`), token use (`tokens.mjs`), the three workflows the Workflow tool runs (`workflows/`), the start check a loop runs (`preflight/start-check.mjs`: the session id, the permission mode from Claude Code's transcript and the Claude Code process, handed to `loop-kit/preflight/start-check.mjs`), the device pool's hook (`device-pool-hook.mjs`), and the names the shared texts are filled in with (`names.json`) |
| `loops.mjs` | the `loops` command on these layers, every command the loop orchestrator's has; `--help` lists each |

`engine/steps.mjs` is the command the main session runs to see where a build run is. It keeps no state and writes
nothing: a step is done when its proof file `<run>/<piece>/proofs/<step>.json` holds a proof of the right shape (see
**Proofs** below), and a piece is finished when its `finish` proof does. It walks a piece's steps in graph order, one
at a time; `next` orders the steps and proves each is reachable, and nothing runs two steps of one piece side by
side. Every command it prints is written out in full: `node "<plugin>/loop-kit/engine/steps.mjs" --run "<run>" …`
and `node "<plugin>/scripts/ua.mjs" …`, with absolute paths, never a short name.

- `node steps.mjs --run <dir>` prints the scope's problems and each proof that does not count, then each piece:
  finished, or can go with the pieces its tasks wait for until each is built (each step its graph's `builtBy` names
  that the piece chose has its proof), and its next step.
- `node steps.mjs --run <dir> --piece p1` prints the piece's chosen steps in graph order, each with its how-to and
  whether its proof is in, the steps left out with the reason, one `limit` line per way back from a chosen step (its
  fix rounds from the graph's `back`, then escalate), and the next step: the first chosen step with no proof. A piece
  that depends on a piece whose loop goes first (`"goesFirst": true`, the objects) is held until that one saved its
  plan: it prints no step, only a `now` line with the command for the step to do first. A wait on any other piece
  holds back only its tasks. After that it walks every step, its plan included; only its builder tasks wait until
  what they need is built.
- `node steps.mjs --run <dir> --calls` prints the shapes the scope writes, then each piece's ways in, the optional
  steps a fact decides, and those that take a run-or-skip call, with their rule.
- `node steps.mjs --run <dir> --release` prints one `plan ready --only` command per piece for the tasks that may go
  now, and what the rest wait for. The tasks are the plan's own pending ones, a fix or deploy task `plan revise` added
  included; a task's waits on other pieces come from `tasks.json`, for the tasks listed there.
- An unknown flag, a flag with no value, or two of `--piece`, `--calls`, `--release` at once is refused with the usage.

`engine/test-data.mjs` holds what the run does with the records its builders made to see their work:

- `node test-data.mjs --run <dir> --test-rows [--log] [--json]` lists every record a builder noted it made (`test
  row:` or `test record:` in its report, read from each piece's plan's local copy); `--log` adds each one the run's
  undo log does not hold yet, so cleanup deletes it.
- `node test-data.mjs --run <dir> --offer-cleanup [--json]` logs the builders' test rows as `--log` does, then writes
  every open change of the undo log to `<run>/leftovers.json` marked `offered`, and prints the line the finish says
  to the person. The finish gate accepts an offered change, so the person sees the result first; cleanup runs only
  when they ask.

`engine/stop-hook.mjs` is the plugin's `Stop` hook (`hooks/hooks.json`). When the session's run (its board names the
session; one with no session counts only when none does) has a piece with a next step it can do now, or every piece
finished and finish is left, it sends the stop back with the steps and the `steps` command. The turn may still end
when a step waits on the person's answer, or when the person asked to stop or pause: the session first writes
`<run>/stop.json` (`{ "why": "<piece or run>: the person asked to stop" }`). While a task of
the run's plans is still running (the solution folder's local copy of each plan in `board.json` `plans`), only a
`foreground` step, which the session does itself, sends the stop back; a builder's own step waits for its report. A run stopped, handed off, ended or idle for 12 hours, a stop
already sent back once (`stop_hook_active`), the same steps sent back twice, and any error let the stop through too.
It reads only the run folders and those plan copies, writes only `<run>/stop-hook.json` (that count), and never calls
the tenant.

## What loop-kit never does

- **It never imports from `skills/`, `loops/`, `agents/` or `hooks/`.** Loops and skills use loop-kit, never the
  reverse. It reaches a loop only through what the loop owns: its `graph.json`, the how-to paths its graph names, and
  its `scripts/finish-check.mjs`.
- **Each layer imports only the layers under it.** The core imports no pack and no adapter. `device/` imports neither
  `app/` nor an adapter; `app/` may import `device/`, never an adapter. `loops.mjs` is the one file that wires them
  all.
- **It names a harness only in `adapters/`**, and in the few files that must read a harness's own input or settings,
  each with its reason: the Stop hook reads its own input; the device pool's hooks read Claude Code's hook input and
  fall back to the session id it sets; the doctor and setup check and add argent's MCP server in Claude Code.
- **Its own texts write a harness's names as placeholders.** The front door's how-tos (`nodes/front-door/`) never
  write the plugin folder variable, the question tool, the tool loader or a full MCP tool name. Each is a placeholder,
  two braces around one of `plugin-root`, `adapter`, `ask-tool`, `tool-loader`, `tool <server> <tool>` or
  `tool-prefix <server>` (`engine/lib/harness-names.mjs`). The release copy (`scripts/release/distribution.mjs`) fills
  each one from the adapter's `names.json`, so the installed text names the exact tool and the source names no
  harness. A placeholder no `names.json` fills stops the copy. The copied texts in `rules/`, `nodes/stages/` and the
  packs keep their originals' words until the originals go.

## Copies, until the loops switch

Everything here but `engine/`, `run/finish.mjs`, `adapters/claude-code/session.mjs` and the adapters' start-check entries is a copy of what loops use
from the loop orchestrator and the shared helpers (`loop-preflight`, `loop-test-data`, `loop-route-map`,
`loop-run-metrics`, `loop-feature-recipes`, `native-device-pool`), and of the few scripts the orchestrator takes from
other helpers (web-browser's browser count, native-visual-check's PNG reader, the perf JSON check,
native-design-spec's design store). loop-kit's own
engine uses them; no loop does yet, and the loops still run the originals. Tests keep each copy the same as its
original until every caller uses loop-kit's; then the original goes. A change to either one is made to both. What
differs on purpose:

- Imports, plugin paths and a text's links point at loop-kit's copies, and so do `registry.json`'s paths. A helper's
  `SKILL.md` becomes a plain text named after its folder (`device/pool/pool.md`), without the skill's frontmatter. A
  text still names a helper by its skill name (`loop-preflight`, `native-device-pool`) where it links to loop-kit's
  copy; those names go when the originals do.
- The session id comes from the adapter (`adapters/claude-code/session.mjs`), not from the harness's variable.
- `run/paths.mjs` reads the plugin's version from `package.json`; the one-time move from `~/.agentic-loops` is in
  `device/paths.mjs`.
- `run/finish.mjs` finishes a graph run, or a front door run handed to another loop. `app/stage-finish.mjs` finishes
  a stage run and passes the others to it.
- The page and data rules of the finish gate live in the loops that own them (below), not in the gate.

## Writing a loop's steps

A loop is its `graph.json` and one how-to per step in `nodes/`. The main session follows
`loops/build-loop/SKILL.md`: for each piece that can go, it runs `steps --piece`, does the next step by its how-to,
writes the step's proof, and runs `steps` again. Every loop's steps follow the same rules. The front door has a map
too (`loops/build-loop/graph.json`, `"frontDoor": true`, `builds: []`): it lists its own steps, its two `pieces` steps
run the pieces' loops, the scope check refuses it as a piece, and its node of each shared step a piece does by the
front door's word (approve) names that step's how-to. There are five front doors (build, repair, scope, test,
review): a run names its own in `R/scope.json` as `"frontDoor": "<loop>"` (a scope that names none is a build-loop
run). The steps every front door shares have their how-tos in `nodes/front-door/`, and a front door's graph names
one as `"howto": "front-door/<step>.md"`. The validator and the plugin check read it.

- **Facts of a loop, in its graph**, so the engine names no loop: `goesFirst` (true: a piece that depends on one of
  this loop's pieces takes no step until that piece saved its plan; the objects), `builtBy` (the steps whose proofs
  make a piece built for the pieces that wait on it; `["build", "deploy"]` when left out), `pageChecks` (true: with
  checks on, each page a piece built owes its page review and browser check result at the finish), `dataChecks`
  (true: with checks on, a piece that chose `prove` owes the data finish gate). `back` lists the ways back from a
  check to `fix` (`retry` in a fix loop, whose `fix` step makes the fix), each with its `limit` of fix rounds and what it counts `per`; `steps --piece` prints them.
- **A loop's own finish check.** With checks on, `run finish` calls `finishProblems({ piece, graph, plan, runDir,
  proofOf, hasFile })` from the loop's `scripts/finish-check.mjs` for each of its pieces, and adds what it returns to
  the gate's problems. app-build-loop's holds each page a piece built to its page review and browser check result
  (`pageChecks`); object-build-loop's holds an object piece to its evidence (`dataChecks`). A loop that owes nothing
  more has no such file.

- **One how-to per step** the loop itself does: `loops/<loop>/nodes/<step>.md` for each work step, `fix`,
  `escalate`, and each shared step with an `own` part. A shared step with no part of its own is the front door's:
  `start` and `scope` are done once for every piece, and each piece's `approve` follows
  `loop-kit/nodes/front-door/approve.md`.
- **Its shape:** `# <step>`, then **Job** (one or two lines), **Do** (numbered, with the exact commands),
  **Done when** (the proof it writes), **If it fails**, **Know this** (rules and traps), **Do not**. About 60 lines
  at most; a rare case goes in `nodes/<step>-<case>.md`, read only when it applies.
- **An optional step says how it is decided.** Every step that is optional on a way, not a check and not an
  `onFail` step, has `"decide": { "skip": "new" }` (or `"run"`) when a fact of the scope settles it (`new`: the
  target is new; `checks`: the person asked for checks; `way:<way>`), so code decides it and the scope writes no
  call; else `"runWhen"`, one sentence the scope's call and its reason apply. With both, the fact only skips it:
  `"decide": { "run": "checks" }` beside a `runWhen` leaves the step out with checks off and has the scope call it
  by its rule with checks on.
- **Short tasks with checks off.** Each build loop has a `draft` step (`"decide": { "skip": "checks" }`) that writes
  the piece's short tasks and spec in one go, and its detailed planning steps say `"decide": { "run": "checks" }`.
  Once a piece's approve has its proof, a planning step chosen only later (checks turned on after it) is left out:
  its plan is saved. A check step that needs what a planning step would have written writes it itself.
- **A piece's own folder** is `<run>/<piece>/`. Before its approve a piece writes its draft tasks in `tasks.json`;
  at approve its spec in `spec.md` and its plan id in `plan.json`; at its finish, its lines for the closing summary
  in `summary.md`.
- **Proofs.** A step's last act is writing `<run>/<piece>/proofs/<step>.json`, a JSON object. A check step's proof
  lists what it found: `{ "issues": [{ "id", "owner", "what", "evidence" }] }`, empty when it passed or every issue
  left was answered by the person. A step the run turns out not to need: `{ "skipped": true, "why": "..." }`, only
  for a step its way does not require (a required step only in the case its node names in `skip`). The person's
  answers at an escalation go in `answers` of the proof they settle (and of `escalate.json`, when one is written):
  `[{ "issue": "<id>", "answer": "accept|park|more|stop", "why": "<their words>" }]`, plus any keys the loop's
  finish reads (the object loop's `target` and `check`). A proof not in this shape does not count: `steps` prints a
  `problem` line naming the file and what is wrong, and the step stays next. Anything proven by a tool read is
  copied into the proof from that read, never from memory. Write a step's proof only once its work is done: a step
  with no proof is the next step.
- **Builders** are sent only by the `send` commands `steps --release` prints: `plan ready <plan> --mark --only
  <tasks>` on the piece's own plan, its id in `<run>/<piece>/plan.json`. Each piece has its own plan, so the call
  sends only that piece's work. A step that builds is done when its tasks are done in the plan.
- **A fix round** stays inside the check step that found the issue: one fix task on the piece's own plan with
  `plan revise`, its tasks in `<run>/<piece>/fixes/<round>.json`, sent through `steps --release` to the builder that
  built it, then the check again, up to the `limit` line `steps --piece` prints; past the limit, the step's
  `escalate.md` asks the person. A cause in another piece is asked to the person too: only they decide to change it.
- **Before a piece's approve saves its plan, nothing changes on the tenant.** Reads, local drafts in the run folder
  and the design store are fine. Approve asks the person first only when they asked to see the plan
  (`"approval": true` in the scope), once for every piece.
- **PRDs and the ticket** are the front door's: its finish updates each changed entity's PRD once and writes
  the ticket's comment once. A loop has no step for either.
- **Shipped text.** A how-to is read by the model running the loop: plain words, exact commands and tool names, no
  repo paths under `builder/`, no PR or ticket numbers.

Each loop owns its `graph.json`, its `nodes/` how-to files and its step scripts. `steps` reads them; it never holds
a loop's own steps.
