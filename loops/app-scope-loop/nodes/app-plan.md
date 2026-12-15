# app-plan

**Job.** Plan the whole app once, before it is cut into tickets, so every ticket builds on the same data model,
roles, navigation and look. It decides what to build, never how a page is laid out.

## Do

1. **Data model.** Load `ua:object-schema-designer` and plan from `## Data`, `## Rules` and the journeys: one line
   per object, its purpose, its key fields with their types, picklist values, how it relates to the others, who
   writes it, and the ticket that makes it. An existing app's objects come from `cache obj` and are marked
   `existing`; a field the PRD adds to one is `changed`. Indexes and object ids are the build run's.
2. **Look and pages.** Load `ua:app-page-planner`. A new app: its `app look` line, at the design width (1440); the
   second width (375) is the responsive pass and gets no look of its own. Every page in `## Screens`: its
   `job · <page>` line, no `design` lines. An existing app: job lines for its new pages only. A list page is a
   table with filters and paging; a record is a page of its own with a path.
3. **The rest of the plan:** roles and access (each role, what it reads and changes, what it is refused); the
   navigation chrome (a side bar or a top bar and its menu, the page the app opens on, the pages each role
   reaches); a new app's kind, a code app unless the person asked for a no-code app (an existing app keeps the
   kind `loops platform` answered); automations (trigger, what each reads and writes, whom it notifies); AI agents
   (job, records, pages that chat with it, or `None.`); integrations (each system, its connection, what goes each
   way).
4. Write them into `R/<piece>/prd.md` under `# App plan`, in the template's shape, then
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd save <app> --file R/<piece>/prd.md --base <base> --record-version <r> --note "App plan" --json`.
5. Write the proof `R/<piece>/proofs/app-plan.json`.

## Done when

```json
{ "objects": 3, "pages": 6, "roles": 2, "automations": 2, "agents": 0, "kind": "code | no-code | existing", "saved": { "version": 1, "recordVersion": 4 } }
```

## If it fails

- A requirement whose pages, records or automations the plan does not name: add them, or ask the person when the
  PRD does not say.

## Know this

- Every requirement's pages, records and automations appear in the plan; every page has its job line.
- The plan is the PRD's `# App plan` part; on a re-run it is the current version's plan, revised for what changed.

## Do not

- Do not write `design` lines or lay out a page: each build run designs its own pages.
- Do not write anything on the tenant but the draft.
