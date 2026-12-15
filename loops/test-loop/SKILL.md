---
name: test-loop
description: The test lifecycle in one command with three modes. discover writes and reviews the cases from the PRD; build turns the approved cases into something that runs (Test Studio for a web app, an evaluation for an AI agent; a mobile app has no test loops); run executes them and writes the report. It works out what the ask is about and runs that thing's own test loop for the mode to the end. Use when the person types /ua:test-loop, or asks to write, automate or run tests without naming what it runs on.
argument-hint: "<discover [--walk] | build | run> <app, ticket or URL> [suite or plan, for run]"
allowed-tools: Bash(node:*), Bash(bash:*), Read, Write, Edit, Skill, AskUserQuestion, ToolSearch, Agent
---

# Test loop

One front door with three modes: `discover` writes and reviews the cases, `build` turns the approved ones into
tests that run, `run` runs them and reports. It works out what the ask is about and gives it to that thing's own
test loop for the mode. That loop's steps run here as a piece of this run, or, while it has no steps of its own,
the whole run is handed to it. The front door writes, automates and runs nothing itself, and asks at most two
questions of its own: the mode, and the app.

Names in this file and in every test loop's how-to: `R` is the run folder the start step makes, `<piece>` the
piece's id in `R/scope.json` (`p1`) and `R/<piece>/` its own folder, `<plan>` the piece's own plan when its loop
saves one. The steps command is `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs"`, written out in full in
every call like every other command.

## Before the run

When the ask names its mode, run the router on it first, as [scope](nodes/scope.md) steps 4 and 5 say, with no
run open. A command the [hand-off](nodes/scope-handoff.md) table lists, or no `command`: do hand-off with no run
(no `R/handoff.json`, no finish) and stop or hand over there. Anything else, or an open mode: open the run.

## The order

1. **The front door's steps**, each by its how-to:
   [start](../../loop-kit/nodes/front-door/start.md), [intake](../../loop-kit/nodes/front-door/intake.md),
   [scope](nodes/scope.md). The run's goal is `test-author` (a `test` run in the shared how-tos): start opens it with
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" run start --goal test-author --platform WEB --scope "<the ask, as the person wrote it>" --json`,
   and its start check is
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/adapters/claude-code/preflight/start-check.mjs" run --loop test-loop --run "R"`.
2. **The pieces.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"` prints the piece: `can go` or
   `finished`, with its next step. `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --piece <piece>`
   prints its chosen steps in order, each with its how-to, the steps left out with the reason, and the `next` one.
   Do that step by its how-to, with the piece's entry in `R/scope.json` and its folder `R/<piece>/`, then run the
   same command again. `halted` after a hand-off: do finish, then hand over as
   [hand-off](nodes/scope-handoff.md) says.
3. **Finish**, once the steps command prints `every piece finished` (or `halted`):
   [finish](../../loop-kit/nodes/front-door/finish.md). It says the result with its links first and offers the
   cleanup in one chat line; [cleanup](../../loop-kit/nodes/front-door/cleanup.md) runs only when the person asks
   for it.

A piece's steps share these how-tos: [builders](../../loop-kit/nodes/front-door/builders.md) (a piece that saves a
plan sends its builders and reads their reports), [escalate](../../loop-kit/nodes/front-door/escalate.md) and
[piece lines](../../loop-kit/nodes/front-door/piece-lines.md) (its part of the closing summary).

## The rule

- A step is done when its how-to writes its proof, `R/<piece>/proofs/<step>.json`. Write it only once the step's
  work is done, and never for a step you did not do: a step with no proof is the piece's next step.
- A test piece that writes nothing on the tenant before its run saves no plan: its `approve` writes
  `{ "skipped": true, "why": "..." }` as its own how-to says. A piece that builds on the tenant through builders
  saves its plan at approve, and its builders go only through
  `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release`, as
  [builders](../../loop-kit/nodes/front-door/builders.md) says.
- A `background` step is started and left to run. A `foreground` step is done in this turn.
- Never end your turn while the steps command names a step you can do now, unless that step waits on the person's
  answer. A wait on the person is always an AskUserQuestion, so the turn does not end while it waits. A line a step
  says to the person (which loop takes the piece, the counts so far) is not an ending: go on in the same turn.
- A step that waits on an agent it started in the background (a judge, a helper, an author) writes
  `R/waiting.json` as `{ "on": "<the agent>", "since": "<now, ISO>" }` and ends the turn: the agent's report wakes
  you. Delete the file when the report comes, then go on. Never wait on a file the agent's how-to does not name: a
  live run polled for a `.judge-done` no one writes and lost ten minutes.
- A `problem` line is fixed before anything else: it names the file and what is wrong. A
  `problem proof <file> <what>` line names a proof that lacks what its step must hold: fix that file, and the step
  counts as done. Never read the plugin's own code (a file a how-to names, such as the `graph.json` approve reads,
  is not code), another run's folder, or search the disk to understand a step
  or a problem: the how-to and the line say what to do; still unclear, say so and ask the person.
- A step that finds the run cannot go on writes `R/stop.json` as `{ "why": "<piece>: <what stopped it>" }`. The
  steps command then prints `halted`: do finish. When the person asks to stop or pause, write `R/stop.json` with
  their words and end the turn.
- A test loop never changes the app, the agent or their data to make a case pass, and never writes or approves a
  case for the person.

## Questions to the person

Ask only what a how-to says to ask: the mode and the app when the ask does not say (scope), what a piece's own
how-tos ask, as many as they allow (its contract or settings, each review round, a run's spend), a fix past its
limit (escalate), and a delete. Every other choice has a default the how-to names.

## The end

The run ends when the finish step has written the closing summary; say it, with the links it names. It is the
piece's own closing lines, which already name the next mode's command, so do not add it again.

## Self-review

The finish step runs the shared [self-review](../../loop-kit/rules/self-review.md). One signal is this command's:
when you had to ask what the ask was about, or a ticket named nothing, add it with
`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals add --run "R" --key router-miss --stage route --reason "<what was missing>"`.
