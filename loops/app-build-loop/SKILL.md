---
name: app-build-loop
description: The WEB app piece of /ua:build-loop, reached only through it. Builds new pages, a feature on existing pages or a set of pages of one UnifyApps WEB app (no-code, or a Code Builder app) as drafts, from a design (Figma frames, a prototype, screenshots) or from a description, and proves them in a browser on the saved draft - a visual check at every width the design has, interaction, a11y and responsive checks at 1440 and 375, and each acceptance and realtime line. Never publishes the app.
argument-hint: "<page name | feature in words> [design: figma link | prototype folder | screenshots] [app]"
allowed-tools: Bash(node:*), Bash(bash:*), Read, Write, Edit, Agent, Skill, AskUserQuestion
user-invocable: false
---

# App build loop

One piece of a `/ua:build-loop` run: the pages, menu items and app settings of one WEB app, built through this
piece's own plan. The front door runs it: it does the intake, the scope, each piece's approve, the cleanup, the
PRD update and the closing summary. This loop's steps are in [graph.json](graph.json), each with its how-to in
[nodes/](nodes/); the front door's steps command names the next one.

Reached any other way, hand the ask to `/ua:build-loop` with the words as typed. A MOBILE app is the native build
loop's: the `start` step gives the piece to `native-build-loop`.
