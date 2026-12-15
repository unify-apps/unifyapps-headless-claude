---
name: build-loop
description: "Builds a ticket or a feature in one command, whatever it needs. Takes a ticket, a Figma link, a link to a page or a reference site, a description or a name; finds the requirement, splits it into pieces (a page, an object, an automation, an AI agent), gives each piece to the loop that builds that kind of thing with only the steps it needs, saves each piece's own plan as soon as its tasks are written and sends each builder task the moment the work it needs is done (shown for one yes first only when the person asks to see the plans), and proves each piece when the person asks for checks: pages checked in a browser, an automation's acceptance lines as test runs, an agent's as test messages. Use when the person types /ua:build-loop, or asks to build a page, a feature, a capability or a ticket without naming what it runs on."
argument-hint: "<ticket key, Figma or page link, description or app> [what to build]"
allowed-tools: Bash(node:*), Bash(bash:*), Read, Write, Skill, AskUserQuestion, ToolSearch, Agent
---

# Build loop

One front door for every build. It finds what the ask needs, splits it into
pieces (one per loop's job: every object of one data model is one piece), and
hands each piece to the loop that builds that kind of thing. Each piece walks
its own steps and runs its own plan. A deck or a video is not built
here: say so in one line. A mobile app is a piece too, built by `native-build-loop`.

Names in this file and in every build loop's how-to: `R` is the run folder the
start step makes, `<piece>` a piece's id in `R/scope.json` (`p1`) and
`R/<piece>/` its own folder, `<plan>` the piece's own plan, the id in
`R/<piece>/plan.json` once its approve saved it. The steps command is
`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs"`, written out in full
in every call like every other command.

This front door's goal is `build` and its loop name `build-loop`: the shared
[start](../../loop-kit/nodes/front-door/start.md) opens the run with
`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" run start --goal build` and runs the start check with
`--loop build-loop`, and [scope](nodes/scope.md) writes `"frontDoor": "build-loop"` into `R/scope.json`.

## Not a build

This command builds UnifyApps apps, objects, automations and AI agents. For an
ask to make a coding agent's own loop, skill, command or plugin, say in one line that this
command does not build those and they are built when asked in plain chat,
then stop.

## The order

1. **The front door's steps**, each by its how-to:
   [start](../../loop-kit/nodes/front-door/start.md), [intake](../../loop-kit/nodes/front-door/intake.md), [scope](nodes/scope.md).
2. **The pieces.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"`
   prints each piece: `can go`, `held`, or `finished`, with the pieces its tasks
   wait for until they are built, and its next step. For each piece with a
   next step, `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --piece <piece>`
   prints its chosen steps in order, each with its how-to, the steps left out
   with the reason, the `limit` line of each check step, and the `next` one.
   Do that step by its how-to, with the piece's entry in `R/scope.json` and its
   folder `R/<piece>/`, then run the same command again. A `held` piece has no
   step to do: do its `now` line first.
3. **Finish**, once the steps command prints `every piece finished` (or
   `halted`): [finish](../../loop-kit/nodes/front-door/finish.md). It says the result with its links
   first and offers the cleanup in one chat line; [cleanup](../../loop-kit/nodes/front-door/cleanup.md)
   runs only when the person asks for it.

Every piece's steps share four how-tos here: [builders](../../loop-kit/nodes/front-door/builders.md)
(sending builder work and reading reports), [fix round](../../loop-kit/nodes/front-door/fix-round.md),
[escalate](../../loop-kit/nodes/front-door/escalate.md) and [piece lines](../../loop-kit/nodes/front-door/piece-lines.md) (its
part of the closing summary).

## The rule

- A step is done when its how-to writes its proof, `R/<piece>/proofs/<step>.json`.
  Write it only once the step's work is done, and never for a step you did
  not do: a step with no proof is the piece's next step.
- Every piece walks its own steps, in the order above, its plan included:
  each piece's `approve` follows [approve](../../loop-kit/nodes/front-door/approve.md) and saves the piece's own
  plan as soon as its tasks are written.
- **Send right away.** The moment a piece's plan is saved, run
  `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release`
  and send every `send` line it prints before anything else, another piece's
  approve included: a task that waits for nothing goes now, not after the
  next plan.
- Builders go only through `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release`,
  fix, deploy and publish tasks too, as [builders](../../loop-kit/nodes/front-door/builders.md) says.
  A `wait` line is a task held until the work it names is done: in its own
  plan, in another piece's (`after`), or the pieces its piece depends on,
  built (their build step has its proof, and their deploy step too when they
  chose one). Then go on at once to the next piece that has a step to do.
  Each time a builder reports, record its report and release again: a task
  waiting on that work goes now. When several reports come in together,
  record each and send what `--release` prints first; their proofs and
  questions come after. The run keeps at most 6 builders at once, across
  every plan.
- A `background` step is started and left to run: builders in one message,
  scripts as background commands. A `foreground` step is done in this turn.
- Never end your turn while the steps command names a step you can do now,
  unless that step waits on the person's answer: a turn that ends then is
  sent back with the step's name, even while builders work. A line a step
  says to the person (what a plan builds, which loop takes a piece) is not an
  ending: go on in the same turn. When only builders or commands of yours are
  working and no step of your own is left, end the turn: their report wakes
  you.
- A `problem` line is fixed before anything else: it names the file and what
  is wrong. A `problem proof <file> <what>` line names a proof that lacks what
  its step must hold (a check step's `"issues"`, or `"skipped": true` with its
  `why`): fix that file, and the step counts as done. Never read the plugin's own code (a file a how-to names, such as the `graph.json` approve reads, is not code), another run's folder, or search
  the disk to understand a step or a problem: the how-to and the line say what
  to do; still unclear, say so and ask the person.
- A step that finds the run cannot go on writes `R/stop.json` as
  `{ "why": "<piece>: <what stopped it>" }`. The steps command then prints
  `halted`: do finish, which offers the cleanup. When the person asks to stop
  or pause, write `R/stop.json` with their words and end the turn.
- Checks run only when the person asks for them. With checks off, each
  piece's `draft` step writes its short tasks and spec in one go, and its
  builders design and test their own work; no task lint runs, because
  `plan propose` refuses what the plan refuses. When the person asks, during
  the run or after it ends, set `"checks": true` in `R/scope.json`, add the
  run-or-skip calls the steps command asks for, then run it: each piece's
  check steps are its next steps (a piece whose plan is saved skips the
  planning steps). After them, write that piece's finish again, then finish
  again; it offers the cleanup.
- **Tests go to `/ua:test-loop`.** "Check it" runs this run's own checks,
  once. When the person asks for tests (test cases, automated or Test Studio
  tests, testing that runs again after later changes, "keep testing it"),
  during the run or after it ends: let the run reach its finish (its checks
  first, when the ask wants those too), then, in the same turn, load
  `ua:test-loop` with `discover <app>` for each app the run built or changed,
  with `--walk` once the app is published. The person approves its cases in
  its review; then go on with `build <app>`, which saves them in Test Studio.
  Never test with agents or test cases of your own: they leave nothing that
  runs again.
- The plans are shown for a yes only when the person asks to see them first
  ("show me the plan before you build"): scope writes `"approval": true` in
  `R/scope.json`, and [approve](../../loop-kit/nodes/front-door/approve.md) asks one question for every
  piece, before the first plan is saved. Otherwise nothing is asked, and each
  approve says in one line what its plan builds.

## Questions to the person

Ask only what a how-to says to ask: the requirement until it is clear
(intake), the plans when the person asked to see them and a question a piece
left open (approve), a builder's question, a fix past its limit or a fault in
another piece or entity (escalate), a delete, a deploy off a UAT tenant, an AI
agent's publish, the write-back to a ticket (finish). Every other choice has a
default the how-to names, or a reason the scope wrote.

## The end

The run ends when the finish step has written the closing summary; say it,
with the links it names.

## Self-review

The finish step runs the shared
[self-review](../../loop-kit/rules/self-review.md).
One signal is this command's: when you had to ask what the ask was about, or a
ticket named nothing, add it with
`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals add --run "R" --key router-miss --stage route --reason "<what was missing>"`.
