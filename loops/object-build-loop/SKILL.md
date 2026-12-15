---
name: object-build-loop
description: The object piece of /ua:build-loop, reached only through it. Changes the data model of a UnifyApps solution (an object, its fields, picklists and indexes), loads or fixes rows, moves from an old object to a new one, or sets a value on a user's own record, as one piece of a build run. Its steps are in graph.json and their how-tos in nodes/; the build loop runs them.
user-invocable: false
---

# Object build loop

The object piece of a `/ua:build-loop` run. It is never started on its own: the build loop finds the ask,
makes this piece and walks its steps with `steps`; the piece saves and runs its own plan.

- Its steps are in [graph.json](graph.json): the reads before the yes (snapshot, file, design, uses), the draft
  tasks and brief (plan; with checks off, one short draft in place of design and plan), then build, deletes,
  prove, rescan after a move, and its part of finish.
- Each step's how-to is `nodes/<step>.md`, and its last act writes the step's proof in `R/<piece>/proofs/`. The `plan` step fills
  [the brief](references/brief.md), which the yes shows.
- `scripts/object-loop.mjs` reads and checks, never writes: `node scripts/object-loop.mjs --help`.

Asked for an object change outside a build run, start `/ua:build-loop` with the ask.
