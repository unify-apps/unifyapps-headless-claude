---
name: ai-agent-fix-loop
description: The AI agent piece of /ua:repair-loop, reached only through it. Fixes a UnifyApps AI agent that answered wrongly, called the wrong tool, refused or scored badly, from a conversation (its words or a trace), a ticket, or the low-scoring cases of an evaluation run; replays each issue as a test message with its trace read, finds the cause layer by layer (instructions, a tool and its automation run, knowledge, a guardrail, the model), fixes it through the agent builder in the piece's own plan, replays the same message and scores the evaluation before and after on a yes to its cost, and publishes only on the person's yes.
argument-hint: "<what went wrong | ticket | experiment run id> [agent]"
allowed-tools: Bash(node:*), Bash(bash:*), Read, Write, Edit, Agent, Skill, AskUserQuestion, ToolSearch
user-invocable: false
---

# AI agent fix loop

The AI agent piece of a `/ua:repair-loop` run: one agent, fixed through this
piece's own plan, one issue at a time, each reproduced before it is touched
and replayed after. The front door runs it: it does the intake, the scope,
each piece's approve, the PRD update, the ticket write-back and the closing
summary. This loop's steps are in [graph.json](graph.json), each with its
how-to in [nodes/](nodes/); the front door's steps command names the next one.

- Before the yes: [scores-before](nodes/scores-before.md) (when the agent
  has an experiment), [reproduce](nodes/reproduce.md) (the message sent
  again, its trace read, the cause found) and [tasks](nodes/tasks.md) (first each issue's verdict, as
  [cause](../../loop-kit/nodes/fix/cause.md) says: not a bug, or whose fault it is).
- After it: [fix](nodes/fix.md), [retest](nodes/retest.md),
  [scores-after](nodes/scores-after.md) and [publish](nodes/publish.md),
  with [retry](nodes/retry.md) rounds and [escalate](nodes/escalate.md) when a
  step cannot close an issue, and its part of [finish](nodes/finish.md).

Reached any other way, hand the ask to `/ua:repair-loop` with the words as
typed. An app or an automation is not this loop's: the front door gives it
to its own fix loop.
