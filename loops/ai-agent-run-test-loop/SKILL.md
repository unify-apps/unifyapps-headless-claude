---
name: ai-agent-run-test-loop
description: Runs the evaluation experiment of a UnifyApps AI agent, waits for it to finish, writes one report with the scorecard, every case's scores and the judge's reasons, the cost and latency, and the history of earlier runs, and, with --fix, starts the AI agent fix loop on the cases under threshold (otherwise names it as the next command). Creates and rewrites no case or metric. Use when /ua:test-loop run hands it an AI agent, or the person asks to run an AI agent's evals or experiment, or wants its scorecard.
argument-hint: "<agent> [experiment name] [--fix]"
allowed-tools: Bash(node:*), Bash(bash:*), Read, Write, Edit, Skill, AskUserQuestion, ToolSearch
user-invocable: false
---

# AI agent test execution

One piece of a `/ua:test-loop run` run: the evaluation experiment of one AI agent, run once after the person's yes to
its spend, waited on to its end and reported, with the cases under threshold handed to the AI agent fix loop or named
as the next command. The front door runs it: it does the intake, the scope and the closing summary. This loop's
steps are in [graph.json](graph.json), each with its how-to in [nodes/](nodes/); the front door's steps command names
the next one.

It runs only what `ai-agent-automate-test-loop` made, and never writes a case, a metric or the agent. Reached any
other way, hand the ask to `/ua:test-loop run` with the words as typed.
