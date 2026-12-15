# draft

## Job
With checks off, short tasks and a spec: what each page shows and what its builder needs from the other pieces.

## Do

1. Read `R/intake/brief.md`, this piece's entry in `R/scope.json`, and `R/<p>/tasks.json` of each piece in its
   `dependsOn` (an object's id and fields, an automation's inputs and outputs); on the design way, the screens.
2. Write `R/<piece>/tasks.json` as the example shows: `t1`, the `app` task (a new app's id is its name in lowercase
   words and hyphens), creates every new page empty with its menu item; then one `page-layout` per page waiting on it, with `noReview` (a page gaining a button: `page-bind`) and `after` naming only the pieces of `dependsOn` it reads, calls or shows (`["p1"]`). A page body: `Build:` in the brief's words,
   its `Data:` lines and light `Check:` line as [the data lines](tasks-data.md) say, on the design way the
   `Design:` and `Values:` lines of [tasks](tasks.md) step 4, `Drafts only: no publish.`, `Read back:`. A code
   app: one `code-app` task per page as [a code app](tasks-code-app.md) says, with no review and no shots.
3. Write `R/<piece>/spec.md` as the example shows: `## Touches` names the app (and a page that exists, by id), never
   a new page, so no page needs a job line. Then write the proof `R/<piece>/proofs/draft.json`.

```json
[{ "id": "t1", "title": "Order Desk: the app and its pages", "kind": "app", "after": [], "dependsOn": [],
   "entity": { "kind": "app", "name": "Order Desk", "id": "order-desk" }, "proof": "The app reads back with its pages and menu items.",
   "body": ["Build: a new no-code app Order Desk, id order-desk.", "Pages: create Dashboard /dashboard, Orders /orders, Order detail /order-detail and Customers /customers, empty, each but Order detail with a menu item.", "Look: light and calm for ops staff at a desk, one blue accent.", "Drafts only: no publish.", "Read back: the app, its pages with their paths, and its menu."] },
 { "id": "t2", "title": "Orders page", "kind": "page-layout", "dependsOn": ["t1"], "after": ["p1"], "noReview": "checks are off: the builder checks its own page",
   "entity": { "kind": "page", "name": "Orders", "app": "Order Desk", "appId": "order-desk" }, "proof": "The outline shows the orders table and the status filter.",
   "body": ["Build: every order, newest first, with a status filter; a row opens Order detail.", "Data: an Orders source fetches Order (OBJ_order) rows (order number, customer, amount, status, created) when the page opens; the table shows them.",
     "Data: the status filter sets a page variable; the source's filter reads it, so the table reloads. Its option values are status's stored values (placed, shipped, cancelled), shown by their labels.", "Data: a row opens Order detail, with the order's id as its page input.",
     "Check: light. Read the page back, run its best practice score and builder gate, then open the preview once at 1440 and see the real rows and values. No other width, and no clicking through filters, states or empty states. Order has no rows: add up to 3, named ZZ_LOOP_build_orders_1 and on, and list each in notes as test row: <object id> <record id> <name>.", "Drafts only: no publish.", "Read back: the page outline and its sources."] }]
```

```markdown
# Order Desk
## Requested outcome
Ops staff see and work orders and customers in one app.
## Touches
- app · Order Desk · new
## Contract
- app look · Order Desk: none because the app task's builder sets the look from its Look line
## Ready when
- Orders lists every order, newest first.
## Assumptions
- Check this: a page builder may add up to 3 ZZ_LOOP_build_ rows to an empty object to see its page with data.
```

## Done when

The proof holds `tasks` and `spec`, the full path of each, and `count`, the number of tasks.

## If it fails

- What a page needs is in no piece's draft and not in the cache: ask the person once whether to add it as a piece.

## Know this

- A page builder checks its own page with its light `Check:` line: nothing else checks it with checks off.

## Do not

- Run impact, page-plan, loading-plan or tasks, write job, design or loading lines, or propose the plan.
