---
name: review-loop
description: Reviews a finished app the way a demanding user and a senior designer would, in one command, before a go-live or a demo. Works out what the ask is about and runs that thing's own review to the end. On a deployed web app it runs the config review (/ua:app-config-review, the performance half) and then the live design critic loop with its sign-out, address, notifications and coverage passes, writes one ticket per root cause after one yes, and ends with one summary naming both reports and the tickets; on a mobile app it runs the native design critic loop; an AI agent's review is its experiment scorecard, an automation's its best-practice report. Use when the person types /ua:review-loop, or asks to review, critique or QA the design or UX of an app, or to check an app before it goes live, without naming a platform.
argument-hint: "<app URL, app name or bundle id> [--pages N] [--flows 'checkout,signup'] [--page home] [--no-tickets] [--experience-only]"
allowed-tools: Bash(node:*), Bash(bash:*), Read, Write, Skill, AskUserQuestion, ToolSearch, Agent
---

# Review loop

One front door for every review. It finds the app the ask is about and hands
it to the critic loop that reviews that kind of app. It reviews nothing
itself, changes nothing on the tenant and asks at most one question of its
own. On a web app it is the go-live command: the config review for
performance, the live critic for the experience, and the tickets. The reports
it ends with are `/ua:repair-loop`'s input.

Names in this file and in every how-to it links: `R` is the run folder the
start step makes. The steps command is
`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs"`, written out in full
in every call like every other command. This run's goal is `audit`: the
start step opens it with
`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" run start --goal audit --platform WEB --scope "<the ask, as the person wrote it>" --json`,
and its start check is
`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/adapters/claude-code/preflight/start-check.mjs" run --loop review-loop --run "R"`.

## The order

1. **The front door's steps**, each by its how-to:
   [start](../../loop-kit/nodes/front-door/start.md), [intake](../../loop-kit/nodes/front-door/intake.md), [scope](nodes/scope.md).
   A review's goal and its done-when are known (a ranked report of the app as
   a user sees it): intake asks only which app, when the ask does not say.
2. **The piece.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"`
   prints each piece: `can go` or `finished`, and its next step. For each
   piece with a next step,
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --piece <piece>`
   prints its chosen steps in order, each with its how-to, and the steps left
   out with the reason. Do the next step by its how-to, with the piece's entry
   in `R/scope.json` and its folder `R/<piece>/`, then run the same command
   again. A run the scope handed on prints `halted`: see
   [hand-off](nodes/scope-handoff.md).
3. **Finish**, once the steps command prints `every piece finished` (or
   `halted`): [finish](../../loop-kit/nodes/front-door/finish.md). Its closing
   summary copies each piece's lines, the review's seven lines among them.
   Nothing was changed, so there is no cleanup to offer.

## The rule

- A step is done when its how-to writes its proof, `R/<piece>/proofs/<step>.json`.
  Write it only once the step's work is done, and never for a step you did
  not do: a step with no proof is the piece's next step.
- A review piece changes nothing in the app, so its approve saves no plan:
  its how-to writes the proof `{ "skipped": true, "why": "A review piece changes nothing, so it saves no plan" }`.
  No builder is sent, and `--release` sends nothing.
- A `background` step is started and left to run: agents in one message,
  scripts as background commands. A `foreground` step is done in this turn.
- Never end your turn while the steps command names a step you can do now,
  unless that step waits on the person's answer. A wait on the person is
  always an AskUserQuestion, so the turn does not end while it waits: never
  end it on a request in plain text, such as "sign in, then tell me".
- A step that waits on agents it started in the background (the config
  reviewers, the explorer and its critics, the merger) writes
  `R/waiting.json` as `{ "on": "<the agents>", "since": "<now, ISO>" }` as
  soon as they are sent, before it ends the turn: their reports wake you. Delete the file when the last report
  comes, then go on. Never start a second explorer while one is at work.
- A `problem` line is fixed before anything else: it names the file and what
  is wrong. Never read the plugin's own code, another run's folder, or search
  the disk to understand a step or a problem: the how-to and the line say
  what to do; still unclear, say so and ask the person.
- A step that finds the run cannot go on writes `R/stop.json` as
  `{ "why": "<piece>: <what stopped it>" }`; the steps command then prints
  `halted`: do finish. When the person asks to stop or pause, write
  `R/stop.json` with their words and end the turn.
- A review changes no page, setting or automation of the app. The critic's core actions with
  test data, a ticket and a sign-out each need the person's yes, as the
  critic's steps ask.

## Questions to the person

Ask only what a how-to says to ask: which app (scope, when the router cannot
tell), the critic's one round of questions and its sign-in again, and the
one yes before any ticket is filed. Every other choice has a default the
how-to names.

## The end

The run ends when the review's summary is said, with the paths of its
reports and of its tickets.

## Self-review

The finish step runs the shared
[self-review](../../loop-kit/rules/self-review.md).
One signal is this command's: when you had to ask what the ask was about,
add it with
`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals add --run "R" --key router-miss --stage route --reason "<what was missing>"`.
