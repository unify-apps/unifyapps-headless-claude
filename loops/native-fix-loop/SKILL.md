---
name: native-fix-loop
description: The MOBILE app piece of /ua:repair-loop, reached only through it. Fixes a UnifyApps MOBILE app - its pages against their design, the issues a list, a board, an audit or a triage left, or one issue described in chat, reproduced first on a reserved test device (or from its automation's runs when nothing shows on a screen) and traced layer by layer to its cause - block config or event, data source, page state, automation, AI agent or object. Each fix is a task of the piece's own plan, read back live, retested on a device by queued test runners (a reproduced issue by replaying its recorded steps), swept for the same bug elsewhere, and shown in a BEFORE | AFTER sheet. Deploys an automation fix once its test passes (a yes off UAT); an AI agent publish and an object change need a yes; never publishes the app.
argument-hint: "<app | page[,page] | issue log | the issue in words> [design | focus]"
allowed-tools: Bash(node:*), Bash(bash:*), Read, Write, Edit, Agent, Skill, AskUserQuestion
user-invocable: false
---

# Native fix loop

One piece of a `/ua:repair-loop` run: the pages and shared modules of one
MOBILE app, fixed as drafts through this piece's own plan. The front door
runs it: it does the intake, the scope, each piece's approve, the cleanup,
the ticket write-back and the closing summary. This loop's steps are in
[graph.json](graph.json), each with its how-to in [nodes/](nodes/); the
front door's steps command names the next one.

- **Two ways in.** One issue described in chat or a ticket:
  [reproduce](nodes/reproduce.md) runs its steps on a reserved test device
  until it shows, records them as a flow and finds its cause. Nothing
  specific, a list, a board or an audit: [triage](nodes/triage.md) finds the
  issues, each with its cause.
- Then [tasks](nodes/tasks.md) (first each issue's verdict, as [cause](../../loop-kit/nodes/fix/cause.md) says: not a
  bug, or whose fault it is), the piece's approve, [fix](nodes/fix.md),
  [retest](nodes/retest.md) on a device, [sweep](nodes/sweep.md) for the
  same bug elsewhere and [shots](nodes/shots.md), with [retry](nodes/retry.md)
  rounds and [escalate](nodes/escalate.md) when a step cannot close an issue,
  and its part of [finish](nodes/finish.md).

Every fix stays a draft the Preview app on the simulators shows. The loop
never publishes the app and never asks to; a client build runs the published
app, so the person publishes when it should get the fixes. A cause in
platform code gets a handoff note, never a change. The fix loop never changes the PRD.

Reached any other way, hand the ask to `/ua:repair-loop` with the words as
typed. A request for something new is not a fix: offer `/ua:build-loop` with
the words. A WEB app is the app fix loop's:
the `start` step gives the piece to `app-fix-loop`.
