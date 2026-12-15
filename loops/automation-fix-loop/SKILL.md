---
name: automation-fix-loop
description: The automation piece of /ua:repair-loop, reached only through it. Fixes a UnifyApps automation that failed or did the wrong thing, from a failed run (its id, or "the nightly sync failed") or a ticket; reproduces each issue with a test run on seed records, finds the cause layer by layer (the input, a step's config or code, a connection, the outside system, a called automation), fixes it through the automation agent in the piece's own plan, re-runs the same input, the PRD's other acceptance lines and every caller, deploys the fix (a yes first off UAT), and sweeps the solution's other automations for the same bug.
argument-hint: "<run id | what went wrong | ticket> [automation]"
allowed-tools: Bash(node:*), Bash(bash:*), Read, Write, Edit, Agent, Skill, AskUserQuestion, ToolSearch
user-invocable: false
---

# Automation fix loop

The automation piece of a `/ua:repair-loop` run: one automation, fixed
through this piece's own plan, one issue at a time, each reproduced before it
is touched and re-run after. The front door runs it: it does the intake, the
scope, each piece's approve, the cleanup, the PRD update, the ticket
write-back and the closing summary. This loop's steps are in
[graph.json](graph.json), each with its how-to in [nodes/](nodes/); the
front door's steps command names the next one.

- Before the yes: [reproduce](nodes/reproduce.md) (the run read, run again on
  seed records, the cause found) and [tasks](nodes/tasks.md) (first each issue's verdict, as
  [cause](../../loop-kit/nodes/fix/cause.md) says: not a bug, or whose fault it is) (one fix task
  per cause, with its callers and its `Reuse:` line).
- After it: [fix](nodes/fix.md), [retest](nodes/retest.md) (the same
  input, the PRD's other lines and every caller), [deploy](nodes/deploy.md),
  [sweep](nodes/sweep.md) (the same bug in other automations), with
  [retry](nodes/retry.md) rounds and [escalate](nodes/escalate.md) when a step
  cannot close an issue, and its part of [finish](nodes/finish.md).

Reached any other way, hand the ask to `/ua:repair-loop` with the words as
typed. An app or an AI agent is not this loop's: the front door gives it to
its own fix loop.
