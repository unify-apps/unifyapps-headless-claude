# page-plan

## Job

The `job` and `design` lines of every new page and every reshaped region, written once into the piece's spec
lines, so each builder and the page reviewer work from the same page.

## Do

1. Load `ua:app-page-planner` once for its method and the line formats.
2. For each page this piece builds or reshapes (`role: build` in `R/<piece>/impact.json`):
   - **design way**: from the page's spec in the design store. One region per top-level section of the frame,
     in frame order, weights by the planner's rule. Each region's text copies every word the design shows in
     it, in quotes and exactly ("Store manager", "Runs the shop day to day"), never a description of the
     words; `(no text)` for a region with none.
   - **description way**: from the person's words, the app's look, and the page rows of the recipe the scope
     entry names ([feature recipes](../../../loop-kit/app/recipes/recipes.md)).
3. Write into `R/<piece>/spec.md` under `## Contract`, each line in the shape of the example below: one
   `- job · <Page>: …` line and one `- design · <Page>:` line with its region lines indented under it, per page.
   A new no-code app also gets one `- app look · <App>: …` line above them, every value in that one line; an app
   that exists gets none. Pages that pass a value between them get one `- state · <App>: …` line.
4. A region a page of the app already has (a table, a filter, cards): read two or three such pages with
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache outline <pageId> --app-id <appId>` and add one line under `## Business rules`:
   `<Page> follows <other page> (<pageId>) for <the region>`. The design gives the look; the app's own pages
   give how its parts behave.
5. Write the proof `R/<piece>/proofs/page-plan.json`.

```markdown
- app look · Order Desk: ledger rows on plain paper, one ink-blue accent · light because ops staff read it at a desk all day · use daily because the team opens it every shift · primary #1f5f8b / #2b77ad / #174a6c · page #f7f6f3 · surface #ffffff / #f1efea · text #1f2328 / #5b6169 · borders #d9d5cc / #e8e5de · status #1d7a46 / #8a5a00 / #b42318 · font Figtree (plain, exact, calm) · type 12 / 14 / 18 / 30 · weights 400 / 600 · radius 4px / 6px / 10px · compact · gaps 8 inside / 24 between · groups ruled sections, no card inside a card · depth borders · icons Lucide outline at 16px · bold the status counts as large figures on the Dashboard · motion none because it is a tool opened every day · brand none named · not white cards with a blue button on each because that fits any admin app · leads the status counts
- state · Order Desk: selected order id in page input · written by Orders · read by Order detail
- job · Orders: for anyone working an order, several times a day · answers which orders are in a given status?; which order do I open next? · main action open an order's detail from its row · states loading, no orders match the filter · signals none
- design · Orders:
  - lead · Order list: every order with its customer, amount, status and created date, newest first; a row opens Order detail · serves answers 2, main action
  - support · Status filter: All, Placed, Shipped, Cancelled, above the list · serves answers 1
  - quiet · No matching orders: says so and offers to clear the filter · serves states
```

The shape is fixed; the values are this example's own. Decide each one as the planner says.

## Done when

The proof holds `spec` (the full path of `R/<piece>/spec.md`), `pages` (the name of each page planned) and, for
a new no-code app, `app` (its name; a new code app: `"kind": "code"`). Approve's `plan propose` checks the lines
and refuses a look line missing a value, a job line missing a part, a page with no design block.

## If it fails

- `plan propose` refuses a line: fix that line in the example's shape; never split a look line over several
  lines or put it under a heading.
- The planner's check (a region that serves no part of the job, a design you would write for any page like
  it) fails: change the lines, not the check.
- A region the person asked for cannot be built with the platform's blocks: keep the simplest form that can,
  and say so in the region's text.

## Know this

- No colour, font, size or gap in the lines: the app look holds them. No block names unless the person named
  one.
- No app chrome as a region: the menu, a bar of links to the app's pages, an app-name link, a hamburger are the
  app's menu, written once as menu items. A new page's menu entry is a menu item, never buttons or links on a
  page.
- A page that only gains a button that opens the new page gets no job or design lines: its task binds it.

## Do not

- Invent a look on the design way: every value comes from the spec.
- Write a region for something the person did not ask for.
