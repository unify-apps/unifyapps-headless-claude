---
name: app-build-test-loop
description: Builds the approved test cases of a UnifyApps WEB app into Test Studio UI tests through the Test Studio create loop. It takes the approved case list the discover loop wrote and hands it to the create loop as its case source, so every approved case ends as a saved Test Studio case, an authored one the contract said not to submit, or a parked reason, with no person in the loop after kickoff, and records the result against each case. Invents no case and runs nothing. Use when /ua:test-loop build hands it a web app, or the person asks to build or automate the approved test cases of a web app in Test Studio.
argument-hint: "<app> [for <app URL>]"
allowed-tools: Bash(node:*), Bash(bash:*), Read, Write, Edit, Agent, Skill, AskUserQuestion
user-invocable: false
---

# App test build

One piece of a `/ua:test-loop build` run: the approved test cases of one WEB app, handed to
`ua:app-test-create-loop` as its case source, and what landed recorded against each case. The front door runs it:
it does the intake, the scope and the closing summary. This loop's steps are in [graph.json](graph.json), each with
its how-to in [nodes/](nodes/); the front door's steps command names the next one.

It writes no case itself, approves none and runs none: the create loop authors every case as its own text says,
with its run contract, its sign-in of each test user once, its helpers, its gate, its parked reasons and its
evaluator.

Reached any other way, hand the ask to `/ua:test-loop build` with the words as typed. A MOBILE app has no test loops: say so in one line and stop.
