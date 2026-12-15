---
name: native-build-loop
description: The MOBILE app piece of /ua:build-loop, reached only through it. Builds new pages, a feature on existing pages or a set of pages of one UnifyApps MOBILE app as drafts, from a design (Figma frames, a prototype, screenshots) or from a description, and proves them on a simulator in the Preview app on the saved draft - a visual check against the design, touch feedback and loading checks per page, and each acceptance and realtime line. The objects, automations and AI agents a feature needs are pieces of their own. Never publishes the app.
argument-hint: "<page name | feature in words> [design: figma link | prototype folder | screenshots] [app]"
allowed-tools: Bash(node:*), Bash(bash:*), Read, Write, Edit, Agent, Skill, AskUserQuestion
user-invocable: false
---

# Native build loop

One piece of a `/ua:build-loop` run: the pages and app settings of one MOBILE app, built through this piece's own
plan and proven on a simulator. The front door runs it: it does the intake, the scope, each piece's approve, the
cleanup, the PRD update and the closing summary. This loop's steps are in [graph.json](graph.json), each with its
how-to in [nodes/](nodes/); the front door's steps command names the next one.

Reached any other way, hand the ask to `/ua:build-loop` with the words as typed. A WEB app is the app build loop's:
the `start` step gives the piece to `app-build-loop`.
