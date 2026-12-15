---
name: feature-prd-loop
description: The feature PRD piece of /ua:scope-loop, reached only through it. Turns a ticket or a feature ask in plain words into a product requirements document for one UnifyApps app. It reads the whole app from the platform, works out every page, object and automation the feature can reach, asks the person every product decision it cannot prove from the app itself, confirms what config alone cannot show by opening the deployed app on exactly those surfaces, then writes a PRD with numbered requirements, the edge cases each one carries, what must not break, and the proof behind every fact — checked by a second agent that did not write it. It builds nothing and writes nothing to the tenant.
user-invocable: false
---

# Feature PRD loop: a vague ask, answered against the real app

One piece of a `/ua:scope-loop` run: one feature of an app that exists, asked in a ticket or in words. A feature
ask arrives short; what it leaves out decides the build (who sees it, what happens on a conflict, the default,
whether what it touches is already relied on elsewhere). This loop answers that against the app as it is. The
front door runs it: it does the routing, the requirement and the closing summary. This loop's steps are in
[graph.json](graph.json), each with its how-to in [nodes/](nodes/); the front door's steps command names the next
one.

Reached any other way, hand the ask to `/ua:scope-loop` with the words and the app's URL as typed. Never run it in
a builder agent or as a plan task.

Two rules hold the whole loop up.

- **Decide only on proof.** A choice the app already answers, consistently, is yours to make, and you name the
  read that proves it. Every other choice is the person's. Every decision goes in the PRD with its proof.
- **No claim without a read.** Every requirement, edge case and line about what must not break cites where its
  fact came from. A fact nothing proved is marked unverified, never smoothed over.

It ends at the document, `features/<app slug>/<firing id>/prd.md`: no tasks, no builds, no tenant writes, no tracker
post. The person types `/ua:plan` next, by hand, when they are ready. It needs the `application-builder` and
`object` bridges; the look step needs the `playwright` MCP and the `app-testing` bridge, and without them the PRD
marks its runtime facts unverified.

What each step reads: [context](references/context.md), [ripple](references/ripple.md),
[decisions](references/decisions.md), [look](references/look.md), [the document](references/prd.md) and the
[review brief](references/review.md).

A second run on the same ask overwrites nothing: a new firing gets a new folder, and the decisions ledger carries
every settled decision forward. A decision the person wants to revisit is named in the ask ("reopen the archive
default"): that row is dropped from the ledger for this run and asked again.
