---
name: app-fix-loop
description: The WEB app piece of /ua:repair-loop, reached only through it. Fixes a UnifyApps WEB app (no-code, or a Code Builder app) - its pages against their design, the issues a list, a board or an audit found, or one issue described in chat, reproduced first by steps run in a browser on the saved draft (or from its automation's runs when nothing shows on a page) and traced layer by layer to its cause - block config or event, data source, page state, automation, AI agent or object. Each fix is a task of the piece's own plan, read back live, retested in a browser at 1440 and 375 (a reproduced issue by replaying its steps), swept for the same bug elsewhere, and shown in a BEFORE | AFTER sheet. Deploys an automation fix once its test passes (a yes off UAT); an AI agent publish and an object change need a yes; publishes the app only when a retest needs it, on a yes.
argument-hint: "<app | page[,page] | issue log | the issue in words> [design | focus]"
allowed-tools: Bash(node:*), Bash(bash:*), Read, Write, Edit, Agent, Skill, AskUserQuestion
user-invocable: false
---

# App fix loop

One piece of a `/ua:repair-loop` run: the pages, the app shell and the
shared modules of one WEB app, fixed as drafts through this piece's own
plan. The front door runs it: it does the intake, the scope, each piece's
approve, the cleanup, the ticket write-back and the closing summary. This
loop's steps are in [graph.json](graph.json), each with its how-to in
[nodes/](nodes/); the front door's steps command names the next one.

- **Two ways in.** One issue described in chat or a ticket:
  [reproduce](nodes/reproduce.md) runs its steps in a browser until it
  shows and finds its cause. Nothing specific, a list, a board or an audit:
  [triage](nodes/triage.md) finds the issues, each with its cause.
- Then [tasks](nodes/tasks.md) (first each issue's verdict, as [cause](../../loop-kit/nodes/fix/cause.md) says: not a
  bug, or whose fault it is), the piece's approve, [fix](nodes/fix.md),
  [retest](nodes/retest.md) at 1440 and 375, [sweep](nodes/sweep.md) for the
  same bug elsewhere and [shots](nodes/shots.md), with [retry](nodes/retry.md)
  rounds and [escalate](nodes/escalate.md) when a step cannot close an issue,
  and its part of [finish](nodes/finish.md).

Every fix stays a draft on the builder preview route. The loop publishes the
app only when a retest cannot see a fix without it, on the person's yes, asked
once; otherwise the person publishes when the published app should get the
fixes. The fix loop never changes the PRD. Moving the fixed
app to another environment is a changeset: offer `ua:changeset-manager` when
the person asks.

Reached any other way, hand the ask to `/ua:repair-loop` with the words as
typed. A request for something new is not a fix: offer `/ua:build-loop` with
the words. A MOBILE app is the native fix loop's:
the `start` step gives the piece to `native-fix-loop`.
