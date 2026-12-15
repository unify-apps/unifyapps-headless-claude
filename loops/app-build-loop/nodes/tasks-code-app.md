# tasks: a code app

Read in place of `tasks.md` § Do steps 2 to 4 when `start` found `kind: code`, or the scope makes a new code app.
Everything else in `tasks.md` holds.

## The tasks

- One `code-app` task per page, entity `{ "kind": "code-app", "name": "<App>", "id": "<appId>" }`, each after
  the one before: the pages share the app's checkout. `ua:code-app-agent` builds it from the source.
- A new code app needs no id and no `app` task: the first page's task creates it.
- With checks off the draft writes no job line: no review and no shots, and the agent's clean `tsc -b` and
  green push are its check.
- A third-party tag goes into the app's own source (its `index.html` or root component), as one more line of
  the first page's task, never into the app's settings.

## Each body

- `Asked: "<the person's words, as typed>"`
- `Route: /<path>`: the address its screen answers on.
- What the screen shows and does, region by region, in the words of the design lines; on the design way its
  `Design:` picture, its crops and every word the design shows, exactly.
- `Done when:` lines, then the rules card of `tasks.md`, then `Read back: the source changed, a clean tsc -b and
  the engine's green push, with the preview address it answers.`
- Never a file's contents: the builder reads and writes the source itself.

## What changes after the build

- The agent's report (the source it changed, a clean `tsc -b`, the engine's green push) is the read-back: there
  is no block config, no drift snapshot, no `task-lint` config trap and no config review.
- Every browser check opens the engine's preview route,
  `https://<host>/agent-api/preview/b/<appId>/main<route>`, the `previewUrl` the push answers.
- A publish happens only on the person's yes, through `publish_code_app`; this loop never asks for one.
