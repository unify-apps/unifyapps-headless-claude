---
name: app-scope-loop
description: The WEB app piece of /ua:scope-loop, reached only through it. Stage one of a UnifyApps WEB app. Turns a rough idea, call notes, a draft PRD, Figma frames or screenshots, or an ask to extend an existing app into an approved PRD, a plan of the whole app and one ticket per buildable slice. Writes the PRD in rounds (a readiness check, a fresh reviewer, at most four questions a round), every version saved on the solution. Plans the data model, roles, the navigation chrome, the app's look at the design width and a job line per page; slices it into a foundation ticket and one per feature; after one yes, creates the empty WEB app (a Code Builder app, or a no-code app when the person asks for one) and files the tickets in build order. Never builds a page, object or automation - each ticket is started with /ua:build-loop.
argument-hint: "<idea in words | PRD doc or file> [design: figma link | screenshots] [app]"
allowed-tools: Bash(node:*), Bash(bash:*), Read, Write, Edit, Agent, Skill, AskUserQuestion, ToolSearch
user-invocable: false
---

# App scope loop

One piece of a `/ua:scope-loop` run: stage one of a WEB app, from what the person has to an approved PRD, a plan
of the whole app, and tickets that `/ua:build-loop` builds one at a time. The front door runs it: it does
the routing, the requirement and the closing summary. This loop's steps are in [graph.json](graph.json), each
with its how-to in [nodes/](nodes/); the front door's steps command names the next one.

Reached any other way, hand the ask to `/ua:scope-loop` with the words as typed. A MOBILE app is the native scope
loop's: the router gives it there, and when it reaches this piece the sources step says so and stops. One feature of an app that exists is `feature-prd-loop`'s.

The PRD lives on the solution, versioned: every teammate reads the same one, and a version edited after its
approval is caught and restored. Its shape is the
[PRD template](../native-scope-loop/references/prd-template.md); each round's reviewer works from the
[PRD reviewer brief](../native-scope-loop/references/prd-reviewer.md).

After the plan approval it makes only a new app's empty shell, through one plan: a Code Builder app unless the
person asked for a no-code app. It never builds a page, object, automation or AI agent, publishes, or deletes an
ticket.
