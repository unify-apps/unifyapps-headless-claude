---
name: ai-agent-scope-loop
description: The AI agent piece of /ua:scope-loop, reached only through it. Stage one of a UnifyApps AI agent. Turns a rough idea, call notes, a draft PRD or an ask to extend an existing agent into an approved PRD (its job, users and channels, conversations, requirements with example exchanges as acceptance lines, instructions outline, tools, knowledge, guardrails, models, rollout), a plan of the agent's parts and one ticket per capability, written in rounds with a fresh reviewer and every version saved on the solution; after one yes, creates the empty agent and files the tickets. Never writes instructions, tools or knowledge itself.
argument-hint: "<idea in words | PRD doc or file> [agent]"
allowed-tools: Bash(node:*), Bash(bash:*), Read, Write, Edit, Agent, Skill, AskUserQuestion, ToolSearch
user-invocable: false
---

# AI agent scope loop

One piece of a `/ua:scope-loop` run: an AI agent, from what the person has to an approved PRD, a plan of the
agent's parts, and tickets that `/ua:build-loop` builds one at a time. The front door runs it: it does the
routing, the requirement and the closing summary. This loop's steps are in [graph.json](graph.json), each with
its how-to in [nodes/](nodes/); the front door's steps command names the next one.

Reached any other way, hand the ask to `/ua:scope-loop` with the words as typed. An app goes to the app's scope
loop and an automation to the automation's, through the same front door.

After the plan approval it makes only a new agent's empty shell, through one plan. It never creates a tool or a
knowledge set, writes instructions beyond the skeleton, publishes, or deletes a ticket.

The PRD's shape is the [PRD template](references/prd-template.md); each round's reviewer works from the
[reviewer brief](references/prd-reviewer.md).
