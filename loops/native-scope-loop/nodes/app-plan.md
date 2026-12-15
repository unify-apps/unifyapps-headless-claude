# app-plan

**Job.** Plan the whole app once, before it is cut into tickets, so every ticket builds on the same data model,
roles, navigation and look. It decides what to build, never how a screen is laid out.

## Do

1. **Data model.** Load `ua:object-schema-designer` and plan from `## Data`, `## Rules` and the journeys: one line
   per object, its purpose, its key fields with their types, picklist values, how it relates to the others, who
   writes it, and the ticket that makes it. An existing app's objects come from `cache obj` and are marked
   `existing`; a field the PRD adds to one is `changed`. Indexes and object ids are the build run's.
2. **Look and screens.** Load `ua:app-page-planner`. A new app: its `app look` line, from the sources and the
   person's words. Every screen in `## Screens`: its `job · <page>` line, no `design` lines. An existing app: job
   lines for its new screens only.
3. **The rest of the plan:** roles and access (each role, what it reads and changes, what it is refused);
   navigation (the tabs or menu, the screen the app opens on, the screens each role reaches); automations
   (trigger, what each reads and writes, whom it notifies); AI agents (job, records, screens that chat with it, or
   `None.`); integrations (each system, its connection, what goes each way).
4. Write them into `R/<piece>/prd.md` under `# App plan`, in the template's shape, then
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd save <app> --file R/<piece>/prd.md --base <base> --record-version <r> --note "App plan" --json`.
5. Write the proof `R/<piece>/proofs/app-plan.json`.

## Done when

```json
{ "objects": 3, "screens": 6, "roles": 2, "automations": 2, "agents": 0, "saved": { "version": 1, "recordVersion": 4 } }
```

## If it fails

- A requirement whose screens, records or automations the plan does not name: add them, or ask the person when the
  PRD does not say.

## Know this

- Every requirement's screens, records and automations appear in the plan; every screen has its job line.
- The plan is the PRD's `# App plan` part; on a re-run it is the current version's plan, revised for what changed.

## Do not

- Do not write `design` lines or lay out a screen: each build run designs its own screens.
- Do not write anything on the tenant but the draft.
