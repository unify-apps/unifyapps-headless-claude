# tasks

A code app: read `tasks-code-app.md` instead of the page tasks below.

## Job

This piece's tasks in `R/<piece>/tasks.json`, each with everything its builder needs; its approve saves them.

## Do

1. One task per piece of work, ids `t1`, `t2`, …, `dependsOn` this piece's tasks only; a task that needs one task of
   another piece names it in `after` (`["p1.t2"]`, or a whole piece built: `["p1"]`; `[]` for none), else it waits for this piece's `dependsOn` pieces. Each task: `id`,
   `title`, `kind`, `entity`, `dependsOn`, `body`, `proof`. A page's entity is `{ "kind": "page", "name", "id"
   (when it exists), "app", "appId" }`. A new app's id is its name in lowercase words and hyphens (`Order Desk` →
   `order-desk`), in every task: `app` task `entity.id`, page `entity.appId`.
2. Per page built, one `page-layout` task: one builder lays it out and binds it (sources, variables, actions,
   loading states as native-loading-states plan.md § 5 says; a new page's menu item), waiting on the `app` task
   only: every new page exists once it is done, so links between pages work; a page gaining only a button: a `page-bind`.
   Every page with a `job` line gets one `page-review` (`ua:page-reviewer`) waiting on its task: the plan refuses
   `noReview` on a page with a job line. A page with none says `"noReview": "<why, 20 characters or more>"`, and
   only its builder checks it (its `Check:` line and app-verify's config review).
3. App work: one `app` task first. It creates a new no-code app and stores its look, and creates every new page of
   this piece empty, by name and path (in an app that exists: "Create the new pages <names>"); also the menu style,
   shared header or a third-party tag (`update_app_settings`). A step only a person can do: a `manual` task.
4. Every body, in this order, five lines at least, no placeholders:
   - `Asked: "<the person's words, as typed>"`
   - `Read: <the cache command for the page>; live on a miss or when stale.`
   - design way, on every task that changes the look: `Design: design/<appId>/screens/<screen>@<width>.png`, one `Crop: <path>`
     per region crop, `Values: design/<appId>/specs/<screen>@<width>.json, 1:1 in CSS px`; the design's words, quoted exactly.
   - on a page that reads or writes data, its `Data:` lines as `tasks-data.md` says; the look is in the
     spec's job and design lines, which the builder's message carries, so the body does not describe it again.
   - `Done when: …` one line per thing that is true after the task.
   - the rules card below, every line, on every `page-layout`, `page-bind` and `app` task.
   - `Write once`, then `Read back: <the read that shows it>`, then `Report each Read back line.`
5. Into `R/<piece>/spec.md`: `## Touches` (`page · <name> · <id or new>`, `app · <App> · <id or new>`) and
   `## Current state (READ)`, one row per page that exists: the read and the fact the plan depends on.
6. `node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-lint/scripts/task-lint.mjs" R/<piece>/tasks.json --platform WEB`: fix every
   blocking line. Then the proof `R/<piece>/proofs/tasks.json`.

## The rules card

```
Rule: Rebuild in place: keep the page id, path and page inputs; remove only the blocks you replace.
Rule: Drafts only: no publish and no deploy.
Rule: Never a user id, email or account number as a data-source input: the automation reads the signed-in user.
Rule: Bind to the real outputs, never the design's sample names, numbers or dates; every list and number has an empty state.
Rule: Every control has a hover look, a visible focus ring and a pointer cursor, and the keyboard reaches it in reading order.
Rule: Every image has alt text, every field a label, every icon-only button a name, every text AA contrast; headings in order.
Rule: Nothing wider than its container at 375 px: no fixed widths, no cut text, no text over text.
Rule: Only what was asked or the design shows: no extra badges, trends, figures, labels or repeated text.
Rule: Keep the design's arrangement: what it shows side by side stays side by side at 1440; the parts of one card share one alignment and even gaps.
Rule: The menu is the app's: a new page's entry is a menu item (apply_navigation_edits), never buttons or links on a page.
Rule: Words, not codes: statuses as words; no record ids, field names or error codes on screen.
Rule: Before each write, compare the blocks you write with the page's snapshot; a block someone else changed stops you.
```

On the design way add `Rule: The design's values 1:1 in CSS px at every width with a spec.` and one rule per known
inconsistency in `design.md` § Notes, with the value to build.

## Done when

The proof holds `tasks` (the full path of `R/<piece>/tasks.json`), `way` and `count`; every task as step 4 says.

## If it fails

- A lint line wrong for this task: change the file so it passes, and record it with
  `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals add --run "R" --key lint-trap-false --stage tasks --reason "<the lint line>" --loop app-build-loop`.

## Know this

- A new page opens to signed-in people from a primary menu item, unless the person said otherwise; a page that
  shows one record opens from its list's rows, with the record's id as a page input.

## Do not

- Write tasks for an object, automation or AI agent: each is a piece of its own, in this piece's `dependsOn`.
- Split a new page into a layout task and a later bind task, or make any task wait on a `page-review`.
