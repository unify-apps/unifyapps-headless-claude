---
name: repair-loop
description: Fixes what is wrong, in one command, whatever it is about. Takes one issue described in chat, a ticket or a whole tracker project, a failed run, or an app to audit; works out the thing each is about (a web app, a Code Builder app, a mobile app, an AI agent, an automation or an object), gives each thing to its own fix loop with its own plan, and runs it to the end, reproduced first, fixed, retested. Use when the person types /ua:repair-loop, or reports a bug, pastes a ticket or asks to fix or repair something without naming what it runs on.
argument-hint: "<issue in words, ticket key or link, tracker project, run id, or app>"
allowed-tools: Bash(node:*), Bash(bash:*), Read, Write, Skill, AskUserQuestion, ToolSearch, Agent
---

# Repair loop

One front door for every fix. It finds what is wrong, names the thing each
issue is about, and hands each thing to the loop that fixes that kind of
thing: every issue on one app is one piece, each automation, each AI agent
and each object a piece of its own. Each piece walks its own steps and runs
its own plan: reproduced first, fixed, retested.

This plugin ships no issue-tracker tools: a ticket reaches the loop as
words, a file, a link, or through the person's own tracker tools when their
session holds any.

Names in this file and in every fix loop's how-to: `R` is the run folder the
start step makes, `<piece>` a piece's id in `R/scope.json` (`p1`) and
`R/<piece>/` its own folder, `<plan>` the piece's own plan, the id in
`R/<piece>/plan.json` once its approve saved it. The steps command is
`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs"`, written out in full
in every call like every other command.

## Not a fix

This command fixes UnifyApps apps, automations, AI agents and objects. A request for
something new ("add analytics", "make the list live") is not a fix: say so
in one line and offer `/ua:build-loop` with the words. For an ask to fix a
Claude loop, skill, command or plugin, say in one line that this command
does not fix those and they are fixed when asked in plain chat, then stop.

## The order

1. **The front door's steps**, each by its how-to:
   [start](../../loop-kit/nodes/front-door/start.md), [intake](../../loop-kit/nodes/front-door/intake.md), [scope](nodes/scope.md).
   In start, `<goal>` is `fix` and `<front door>` is `repair-loop`:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" run start --goal fix --platform WEB --scope "<the ask, as the person wrote it>" --json`,
   then `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/adapters/claude-code/preflight/start-check.mjs" run --loop repair-loop --run "R"`.
2. **The pieces.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"`
   prints each piece: `can go`, `held`, or `finished`, with the pieces its tasks
   wait for until they are built, and its next step. For each piece with a
   next step, `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --piece <piece>`
   prints its chosen steps in order, each with its how-to, the steps left out
   with the reason, the `limit` line of each step that goes back to fix, and
   the `next` one. Do that step by its how-to, with the piece's entry in
   `R/scope.json` and its folder `R/<piece>/`, then run the same command
   again. A `held` piece has no step to do: do its `now` line first.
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
  plan as soon as its fix tasks are written.
- **No proof, no fix.** A piece writes a fix task only for an issue it
  reproduced, or whose cause it read back; any other issue goes to the
  person with the one question that would unblock it.
- **Send right away.** The moment a piece's plan is saved, run
  `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release`
  and send every `send` line it prints before anything else, another piece's
  approve included.
- Builders go only through `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release`,
  fix, deploy and publish tasks too, as [builders](../../loop-kit/nodes/front-door/builders.md) says.
  Each time a builder reports, record its report and release again. The run
  keeps at most 6 builders at once, across every plan.
- A `background` step is started and left to run: builders in one message,
  scripts as background commands. A `foreground` step is done in this turn.
- Never end your turn while the steps command names a step you can do now,
  unless that step waits on the person's answer: a turn that ends then is
  sent back with the step's name, even while builders work. A line a step
  says to the person (which loop takes a piece, what a plan fixes) is not an
  ending: go on in the same turn. When only builders or commands of yours
  are working and no step of your own is left, end the turn: their report
  wakes you.
- A `problem` line is fixed before anything else: it names the file and what
  is wrong. Never read the plugin's own code (a file a how-to names, such as the
  `graph.json` approve reads, is not code), another run's folder, or search
  the disk to understand a step or a problem: the how-to and the line say
  what to do; still unclear, say so and ask the person.
- A step that finds the run cannot go on writes `R/stop.json` as
  `{ "why": "<piece>: <what stopped it>" }`. The steps command then prints
  `halted`: do finish, which offers the cleanup. When the person asks to stop
  or pause, write `R/stop.json` with their words and end the turn.
- Every fix is retested, checks or not: the retest is a step of every piece.
  `"checks": true` adds only the checks the person asked for beyond it.
- `sweep` (the same bug elsewhere) and `shots` (before and after pictures)
  run only when scope calls them, each by its rule with a reason: a fault in
  something others share is swept, an issue a person sees on a page gets its
  pictures. When the person says "sweep it", during the run or after it ends,
  set that piece's `sweep` call to `{ "run": true, "why": "the person asked" }`
  in `R/scope.json` and run the steps command: sweep is its next step. After
  it, write that piece's finish again, then finish again.
- The plans are shown for a yes when the person asks to see them first, or
  when the issues came from a list, a board or an audit: scope writes
  `"approval": true` in `R/scope.json`, and [approve](../../loop-kit/nodes/front-door/approve.md)
  asks one question that covers every piece, before the first plan is saved. A
  reproduced issue starts at once.

## Questions to the person

Ask only what a how-to says to ask: what is wrong until it is clear
(intake), what the issue is about when nothing says (scope), the repro
question when an issue would not show, the plans when approval is on, a
builder's question, a fix past its limit or a fault in another entity
(escalate), a delete, a deploy off a UAT tenant, an AI agent's publish, an
object change, the write-back to a ticket (finish). Every other choice has a
default the how-to names, or a reason the scope wrote.

## The end

The run ends when the finish step has written the closing summary; say it,
with the links it names. Every fix stays a draft, except an automation
deployed once its retest passed and an AI agent published on the person's
yes. The fix loops never publish an app. The fix loop never changes the PRD
of its own accord: the finish updates it only when a fix changed what it says.

## Self-review

The finish step runs the shared
[self-review](../../loop-kit/rules/self-review.md).
One signal is this command's: when you had to ask what the ask was about, or a
ticket named nothing, add it with
`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals add --run "R" --key router-miss --stage route --reason "<what was missing>"`.
