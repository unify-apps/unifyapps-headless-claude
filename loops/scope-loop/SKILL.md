---
name: scope-loop
description: Turns an idea, call notes, a draft PRD, Figma frames, a ticket or "extend this" into an approved PRD, a plan and tickets, in one command, by working out what the ask is about (a web app, a Code Builder app, a mobile app, one feature of an app that exists, an AI agent, or an automation) and running that thing's own scope loop to the end. Use when the person types /ua:scope-loop, or asks to write a PRD, plan or scope something without naming what it runs on.
argument-hint: "<idea, PRD, ticket key, Figma link or app> [whole app]"
allowed-tools: Bash(node:*), Bash(bash:*), Read, Write, Skill, AskUserQuestion, ToolSearch, Agent
---

# Scope loop

One front door for every scope. It finds what the ask is about and gives it
to that thing's own scope loop: a web app, a mobile app, one feature of an
app that exists, an AI agent, or a set of automations. That loop writes the
PRD, the plan and the tickets. The front door plans nothing itself and asks
only what the target needs.

Names in this file and in every scope loop's how-to: `R` is the run folder
the start step makes, `<piece>` the piece's id in `R/scope.json` (`p1`) and
`R/<piece>/` its own folder. The steps command is
`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs"`, written out in full
in every call like every other command.

The run's goal is `scope`: start opens it with
`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" run start --goal scope --platform WEB --scope "<the ask, as the person wrote it>" --json`
and runs the start check with `--loop scope-loop`. Its scope writes
`"frontDoor": "scope-loop"` into `R/scope.json`.

## The order

1. **The front door's steps**, each by its how-to:
   [start](../../loop-kit/nodes/front-door/start.md), [intake](../../loop-kit/nodes/front-door/intake.md), [scope](nodes/scope.md).
2. **The piece.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"`
   prints the piece: `can go` or `finished`, and its next step.
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --piece p1`
   prints its chosen steps in order, each with its how-to, the steps left out
   with the reason, and the `next` one. Do that step by its how-to, with the
   piece's entry in `R/scope.json` and its folder `R/p1/`, then run the same
   command again.
3. **Finish**, once the steps command prints `every piece finished` (or
   `halted`): [finish](../../loop-kit/nodes/front-door/finish.md). It says the
   PRD version and the tickets first, in build order, each with the command
   that starts it.

## The rule

- A step is done when its how-to writes its proof, `R/<piece>/proofs/<step>.json`.
  Write it only once the step's work is done, and never for a step you did
  not do: a step with no proof is the piece's next step.
- The piece walks its own steps in the order above. Its `approve` is its
  plan approval: one question naming the tickets, and the empty app or agent
  a new one starts as. It is asked every time; nothing is filed or made
  before the yes. A scope piece of a thing that exists saves no plan.
- Builders go only through `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release`,
  as [builders](../../loop-kit/nodes/front-door/builders.md) says: the one
  task that makes a new app or agent empty, and nothing else.
- Never end your turn while the steps command names a step you can do now,
  unless that step waits on the person's answer. A line a step says to the
  person (which loop takes the piece, a round's count) is not an ending: go
  on in the same turn.
- A `problem` line is fixed before anything else: it names the file and what
  is wrong. Never read the plugin's own code, another run's folder, or search
  the disk to understand a step or a problem: the how-to and the line say
  what to do; still unclear, say so and ask the person.
- A step that finds the run cannot go on, or the person's "keep it for
  later", writes `R/stop.json` as `{ "why": "<piece>: <what stopped it>" }`.
  The steps command then prints `halted`: do finish. The PRD draft stays on
  the solution for a later run.

## Questions to the person

Ask only what a how-to says to ask: the target while it is unclear
(intake), what the ask is for when the router cannot tell (scope), the run
settings, each PRD round's questions, the PRD approval and the plan
approval (the piece's steps). Every other choice has a default the how-to
names.

## The end

The run ends when the finish step has written the closing summary; say it,
with the links it names. The loop never builds a page, an object, an
automation or an agent's parts: each ticket is one `/ua:build-loop` run the
person starts in a new session, the foundation ticket first.

## Self-review

The finish step runs the shared
[self-review](../../loop-kit/rules/self-review.md).
One signal is this command's: when you had to ask what the ask was about, or a
ticket named nothing, add it with
`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals add --run "R" --key router-miss --stage route --reason "<what was missing>"`.
