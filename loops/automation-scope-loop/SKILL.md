---
name: automation-scope-loop
description: The automation piece of /ua:scope-loop, reached only through it. Stage one of a UnifyApps automation, or a set of automations that work together. Turns a rough idea, call notes, a draft PRD or an ask to extend existing automations into an approved PRD (triggers, inputs and outputs, steps, systems and connections, rules, requirements with given-then acceptance lines, failure handling, rollout), a plan with one ticket per automation in dependency order, written in rounds with a fresh reviewer and every version saved on the solution; after one yes, files the tickets. Never writes an automation itself.
argument-hint: "<idea in words | PRD doc or file> [automation]"
allowed-tools: Bash(node:*), Bash(bash:*), Read, Write, Edit, Agent, Skill, AskUserQuestion, ToolSearch
user-invocable: false
---

# Automation scope loop

One piece of a `/ua:scope-loop` run: an automation, or a set of them, from what the person has to an approved
PRD, a plan, and tickets that `/ua:build-loop` builds one at a time. The front door runs it: it does the
routing, the requirement and the closing summary. This loop's steps are in [graph.json](graph.json), each with
its how-to in [nodes/](nodes/); the front door's steps command names the next one.

Reached any other way, hand the ask to `/ua:scope-loop` with the words as typed. An app goes to the app's scope
loop and an AI agent to the agent's, through the same front door.

It makes nothing on the tenant: never an automation, a connection, a deploy or a ticket delete. The build loop's
first task makes the empty automation.

The PRD's shape is the [PRD template](references/prd-template.md); each round's reviewer works from the
[reviewer brief](references/prd-reviewer.md).
