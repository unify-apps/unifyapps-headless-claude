---
name: ai-agent-automate-test-loop
description: "Turns the approved test cases of a UnifyApps AI agent into an evaluation that can run: a dataset with one test case per approved conversation, the metrics that check each expected answer (exact, contains, or a judge with the case's rubric), and an experiment binding the agent, the dataset and the metrics, built through the agent builder as a plan and read back, with every case's dataset item recorded against it. Runs nothing. Use when /ua:test-loop build hands it an AI agent, or the person asks to turn an AI agent's cases into an eval, dataset or experiment."
argument-hint: "<agent>"
allowed-tools: Bash(node:*), Bash(bash:*), Read, Write, Edit, Agent, Skill, AskUserQuestion, ToolSearch
user-invocable: false
---

# AI agent test automation

One piece of a `/ua:test-loop build` run: the approved conversations of one AI agent become an evaluation the run
loop can start, a dataset, the metrics that check it and an experiment, all made by the agent-builder through this
piece's own plan. The front door runs it: it does the intake, the scope, the approve that saves the plan and the
closing summary. This loop's steps are in [graph.json](graph.json), each with its how-to in [nodes/](nodes/); the
front door's steps command names the next one.

Only approved cases become items, and nothing is approved here. The experiment is created, never started: that is
the run loop's. Reached any other way, hand the ask to `/ua:test-loop build` with the words as typed.
