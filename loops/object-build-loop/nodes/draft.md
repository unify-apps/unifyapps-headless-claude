# draft

**Job.** With checks off, short tasks and a spec: each object with its fixed id and every field by name, which the
other pieces' drafts read from `R/<piece>/tasks.json`.

## Do

1. Read `R/intake/brief.md`, this piece's entry in `R/scope.json`, and `R/<piece>/reads.md` and `R/<piece>/dependents.md` if any.
2. Write `R/<piece>/tasks.json` as the example shows: an `object` task per object made or changed, an object before the
   ones that look it up. Body lines: `Build:` with the object id (new: `OBJ_<snake_case singular>`, or the style
   the solution's objects use), `Fields:` (type, required, unique, picklist codes with labels, a lookup's object),
   `Key:`, `Used by:`, `Test it yourself:`, `Read back:`; an object a record-change automation of the run watches
   adds `Turn on its record-change events (logging.supportsWebhook).` Rows or a user's value: the `record` or
   `governance` task of [plan](plan.md) step 3, the ask's own rows saved first as `R/<piece>/rows/<object id>.json`. A
   move: [plan-move](plan-move.md); 10 calls of rows or more: [plan-big-load](plan-big-load.md).
3. Check every new id is free with one `mcp__plugin_ua_object__get_objects` call, `objectIds` the planned ids: an id
   it finds is taken: add the app's short name (`OBJ_order_desk_customer`), check again. Other drafts copy these ids.
4. Write `R/<piece>/spec.md` as the example shows, with `## Expected deletes` (what the piece removes, or `none`) and a
   `deploy <automation>` line under `## Ready when` per automation a move repoints. Then the proof (Done when).

```json
[{ "id": "t1", "title": "Customer object", "kind": "object", "entity": { "kind": "object", "name": "Customer" },
   "dependsOn": [], "proof": "The object reads back with every field the body lists, and its key.",
   "body": ["Build: the new object Customer, id OBJ_customer.", "Fields: name (text, required); email (email, required, unique).", "Key: email.",
     "Used by: the Order object's lookup and the Order Desk pages.", "Test it yourself: read the object back and see every field above.", "Read back: its fields and key."] },
 { "id": "t2", "title": "Order object", "kind": "object", "entity": { "kind": "object", "name": "Order" },
   "dependsOn": ["t1"], "proof": "The object reads back with every field the body lists, and its key.",
   "body": ["Build: the new object Order, id OBJ_order.", "Fields: order number (text, required, unique); customer (lookup to OBJ_customer, required); amount (number); status (picklist: placed \"Placed\", shipped \"Shipped\", cancelled \"Cancelled\"); shipped on (date and time).",
     "Key: order number.", "Used by: the Order shipped email and Look up order automations, the Order Desk pages.", "Turn on its record-change events (logging.supportsWebhook).",
     "Test it yourself: read the object back and see every field above.", "Read back: its fields, key, picklists and settings."] }]
```

```markdown
# Order Desk data
## Requested outcome
Orders and their customers are stored for the Order Desk.
## Touches
- object · Customer · new
- object · Order · new
## Contract
- object · create · Order: OBJ_order; order number (key), customer → Customer, amount, status, shipped on
## Ready when
- Customer and Order read back with every field.
```

## Done when
The proof: `{ "tasks": "R/<piece>/tasks.json", "spec": "R/<piece>/spec.md" }`, written to `R/<piece>/proofs/draft.json`.

## If it fails
- A field the brief does not settle (the key, a picklist's values): pick the plainest; a `Check this:` line says it.

## Know this

- A body names every field it sets, never a count of fields, columns or indexes; no task deletes.

## Do not
Load a design skill, run design, plan or the task lint, ask anything, or propose the plan: approve does.
