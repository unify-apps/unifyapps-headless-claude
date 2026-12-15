---
name: ai-agent-design-test-loop
description: Designs and reviews the test cases of a UnifyApps AI agent from its PRD. Each case is a conversation (the user's turns, the tool the agent should call, the expected answer or refusal) citing the requirement and acceptance ids it proves, saved in the agent's tests folder as the source the automate loop turns into an evaluation dataset; the person reviews them in one HTML page whose decisions the loop applies until every case is approved or rejected. Writes nothing to Evaluation and never changes the agent. Use when /ua:test-loop discover hands it an AI agent, or the person asks to write or review the test cases or eval cases of an AI agent.
argument-hint: "<agent> [journeys or a ticket that narrows the scope]"
allowed-tools: Bash(node:*), Bash(bash:*), Read, Write, Edit, Agent, Skill, AskUserQuestion, ToolSearch
user-invocable: false
---

# AI agent test design

One piece of a `/ua:test-loop discover` run: the test cases of one AI agent, each a conversation, written from its
PRD and reviewed by the person in one HTML page, in the same shape and with the same tool as an app's cases. They are
saved in `tests/<agent slug>/design/` as the source `ai-agent-automate-test-loop` turns into an evaluation dataset.
The front door runs it: it does the intake, the scope and the closing summary. This loop's steps are in
[graph.json](graph.json), each with its how-to in [nodes/](nodes/); the front door's steps command names the next
one.

It writes nothing to the agent or to Evaluation. Reached any other way, hand the ask to `/ua:test-loop discover` with
the words as typed.
