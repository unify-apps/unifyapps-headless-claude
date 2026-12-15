---
name: app-discover-test-loop
description: Discovers and reviews the manual test cases of a UnifyApps WEB app from its PRD, and with --walk from a walk of the live app as well. Each case cites the requirement and acceptance ids it proves, or the behaviour the walk saw; the cases are saved in the app's tests folder as the case source the build test loop hands to Test Studio, and the person reviews them in one HTML page whose decisions the loop applies until every case is approved or rejected. Writes nothing to Test Studio and never changes the app. Use when /ua:test-loop discover hands it a web app, or the person asks to discover, write or review the test cases of a web app.
argument-hint: "<app> [flows, a ticket or a document that narrows the scope] [--walk]"
allowed-tools: Bash(node:*), Bash(bash:*), Read, Write, Edit, Agent, Skill, AskUserQuestion, ToolSearch
user-invocable: false
---

# App test discovery

One piece of a `/ua:test-loop discover` run: the manual test cases of one WEB app, written from its PRD (on the walk
way from a walk of the live app too), reviewed by the person in one HTML page, and saved in `tests/<app slug>/` as
the case source `app-build-test-loop` hands to Test Studio. The front door runs it: it does the intake, the scope and
the closing summary. This loop's steps are in [graph.json](graph.json), each with its how-to in [nodes/](nodes/);
the front door's steps command names the next one.

It writes nothing to Test Studio, runs no case, and never changes the app, its data or its config to make a case
pass. The app's [design contract](references/design-contract.md), the [case rules](references/cases.md) and the
[helper brief](references/helper-brief.md) are its own.

| File in `tests/<app slug>/` | What it is |
| --- | --- |
| `design-contract.md` | the contract, filled at kickoff and read by every later run |
| `design/cases.json` | every case with its decision and review history; the source of truth |
| `design/cases.md` | the approved cases in the scenario-list shape the build test loop hands to Test Studio |
| `loops/<firing id>/` | this firing's review page, its decisions file and each helper's file |
| `loop-ledger.json` | shared with the Test Studio loops; one `discover-loop` row per firing |

Reached any other way, hand the ask to `/ua:test-loop discover` with the words as typed. A MOBILE app has no test loops: say so in one line and stop.
