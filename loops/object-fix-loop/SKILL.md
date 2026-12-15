---
name: object-fix-loop
description: The object piece of /ua:repair-loop, reached only through it. Fixes wrong, missing or repeated values in a UnifyApps object's records, or a field, type, picklist or required flag that refuses or loses what is saved; shows each issue on the object as it is now, settles whether it is a bug at all and who put the values in, fixes the object (by the main session itself for one field, one picklist value or under 10 row writes, else through the FDE agent) and the automation or page that wrote them, and counts again.
argument-hint: "<object | what is wrong with its records | ticket>"
allowed-tools: Bash(node:*), Bash(bash:*), Read, Write, Edit, Agent, Skill, AskUserQuestion, ToolSearch
user-invocable: false
---

# Object fix loop

The object piece of a `/ua:repair-loop` run: one object, its records or its
fields. The front door runs it: it does the intake, the scope, each piece's
approve, the cleanup, the ticket write-back and the closing summary. This
loop's steps are in [graph.json](graph.json), each with its how-to in
[nodes/](nodes/); the front door's steps command names the next one.

- Before the yes: [reproduce](nodes/reproduce.md) (the wrong rows counted and
  their keys saved, or the field read back) and [tasks](nodes/tasks.md)
  (first each issue's verdict, as [cause](../../loop-kit/nodes/fix/cause.md)
  says: not a bug, the object itself, or the automation or page that wrote
  the values).
- After it: [fix](nodes/fix.md), [deletes](nodes/deletes.md) when rows or a
  field must go, [retest](nodes/retest.md) (counted again), with
  [retry](nodes/retry.md) rounds and [escalate](nodes/escalate.md) when a step
  cannot close an issue, and its part of [finish](nodes/finish.md).

A small fix costs no plan: one field, one picklist value, or rows under 10
writes are made by the main session itself and read back at once. Anything
bigger goes to the FDE agent through this piece's own plan, and many rows go
through a one-off automation.

Reached any other way, hand the ask to `/ua:repair-loop` with the words as
typed. Building a new object or changing the data model on purpose is not a
fix: offer `/ua:build-loop` with the words.
