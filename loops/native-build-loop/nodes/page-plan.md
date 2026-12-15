# page-plan

## Job

The `job` and `design` lines of every new page and every reshaped region, written once into the piece's spec
lines, so each builder and the page reviewer work from the same page.

## Do

1. Load `ua:app-page-planner` once for its method and the line formats.
2. For each page this piece builds or reshapes (`role: build` in `R/<piece>/impact.json`):
   - **design way**: from the page's spec in the design store. One region per top-level section of the frame,
     in frame order, weights by the planner's rule. Each region's text copies every word the design shows in
     it, in quotes and exactly, never a description of the words; `(no text)` for a region with none.
   - **description way**: from the person's words, the app's look, and the page rows of the recipe the scope
     entry names ([feature recipes](../../../loop-kit/app/recipes/recipes.md)).
3. Write into `R/<piece>/spec.md` under `## Contract`, each line in the shape of the example below: one
   `- job · <Page>: …` line and one `- design · <Page>:` line with its region lines indented under it, per page.
   A new mobile app gets one `- app look · <App>: none because a mobile app keeps the tenant's theme` line above
   them; an app that exists gets none. Pages that pass a value between them get one `- state · <App>: …` line.
4. A region a page of the app already has (a list, a filter, cards): read two or three such pages with
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache outline <pageId> --app-id <appId>`
   and add one line under `## Business rules`: `<Page> follows <other page> (<pageId>) for <the region>`.
5. Write the proof `R/<piece>/proofs/page-plan.json`.

```markdown
- app look · Field Leave: none because a mobile app keeps the tenant's theme
- state · Field Leave: selected request id in page input · written by Requests · read by Request detail
- job · Requests: for a field agent, a few times a week · answers which of my requests are waiting?; how many days do I have left? · main action open a request from its card · states loading, no requests yet · signals none
- design · Requests:
  - lead · Request list: each request with its dates, type and status, newest first; a card opens Request detail · serves answers 1, main action
  - support · Days left: the days of leave left this year, above the list · serves answers 2
  - quiet · No requests yet: says so and offers to make one · serves states
```

The shape is fixed; the values are this example's own. Decide each one as the planner says.

## Done when

The proof holds `spec` (the full path of `R/<piece>/spec.md`), `pages` (the name of each page planned) and, for
a new app, `app` (its name). Approve's `plan propose` checks the lines and refuses a job line missing a part or a
page with no design block.

## If it fails

- `plan propose` refuses a line: fix that line in the example's shape; never split a line or put it under a heading.
- The planner's check (a region that serves no part of the job, a design you would write for any page like it)
  fails: change the lines, not the check.
- A region the person asked for cannot be built with the platform's blocks: keep the simplest form that can, and
  say so in the region's text.

## Know this

- No colour, font, size or gap in the lines. No block names unless the person named one.
- No app chrome as a region: the bottom bar and the header are the app's. A new page's entry is a bottom-bar tab
  or a push from another page's button, which that page's task binds.
- A page that only gains a button that opens the new page gets no job or design lines: its task binds it.

## Do not

- Invent a look on the design way: every value comes from the spec.
- Write a region for something the person did not ask for.
