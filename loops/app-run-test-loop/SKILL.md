---
name: app-run-test-loop
description: Runs a Test Studio suite or plan of a UnifyApps WEB app through the Test Studio triage loop, which starts the run, polls it to its end and classifies every red (with --heal it also heals the locator ones and files tickets after a yes), then writes one HTML report of every case's result with the triage verdict beside each red and the app's run trend from its loop ledger. Creates and rewrites no case. Use when /ua:test-loop run hands it a web app, or the person asks to run the automated tests of a web app or wants a test run report.
argument-hint: "<app> [suite or plan name] [--heal]"
allowed-tools: Bash(node:*), Bash(bash:*), Read, Write, Edit, Agent, Skill, AskUserQuestion, ToolSearch
user-invocable: false
---

# App test execution

One piece of a `/ua:test-loop run` run: one Test Studio suite or plan of a WEB app, run through
`ua:app-test-triage-loop`, which starts it, polls it to its end and gives every red a verdict, then one HTML page of
every case with the app's run trend. The front door runs it: it does the intake, the scope and the closing summary.
This loop's steps are in [graph.json](graph.json), each with its how-to in [nodes/](nodes/); the front door's steps
command names the next one.

It never writes or approves a case, never changes the app, and never ends a run early. A ticket to verify goes to
the signoff loop, which the front door names for a `run` on a ticket.

Reached any other way, hand the ask to `/ua:test-loop run` with the words as typed. A MOBILE app has no test loops: say so in one line and stop.
