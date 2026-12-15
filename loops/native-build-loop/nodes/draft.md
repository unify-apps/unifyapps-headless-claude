# draft

## Job

With checks off, short tasks and a spec: what each page shows and what its builder needs from the other pieces.

## Do

1. Read `R/intake/brief.md`, this piece's entry in `R/scope.json`, and `R/<p>/tasks.json` of each piece in its
   `dependsOn` (an object's id and fields, an automation's inputs and outputs); on the design way, the screens.
2. Write `R/<piece>/tasks.json` as the example shows: `t1`, the `app` task (a new MOBILE app's id is its name in
   lowercase words and hyphens), creates every new page empty; then one `page-layout` per page waiting on it, with
   `noReview` (a page gaining a button: `page-bind`) and `after` naming only the pieces of `dependsOn` it reads,
   calls or shows (`["p1"]`). A page body: `Build:` in the brief's words, its `Data:` lines and light `Check:` line
   as [the data lines](tasks-data.md) say, on the design way the `Design:` and `Values:` lines of
   [tasks](tasks.md) step 4, `Drafts only: no publish.`, `Read back:`.
3. Write `R/<piece>/spec.md` as the example shows: `## Touches` names the app (and a page that exists, by id),
   never a new page, so no page needs a job line. Then write the proof `R/<piece>/proofs/draft.json`.

```json
[{ "id": "t1", "title": "Field Leave: the app and its pages", "kind": "app", "after": [], "dependsOn": [],
   "entity": { "kind": "app", "name": "Field Leave", "id": "field-leave" }, "proof": "The app reads back with its pages.",
   "body": ["Build: a new MOBILE app Field Leave, id field-leave.", "Pages: create Requests and Request detail, empty; Requests is a bottom-bar tab.", "Look: the tenant's theme.", "Drafts only: no publish.", "Read back: the app and its pages."] },
 { "id": "t2", "title": "Requests page", "kind": "page-layout", "dependsOn": ["t1"], "after": ["p1"], "noReview": "checks are off: the builder checks its own page",
   "entity": { "kind": "page", "name": "Requests", "app": "Field Leave", "appId": "field-leave" }, "proof": "The outline shows the request list and the days left.",
   "body": ["Build: the agent's leave requests, newest first, and the days left this year; a card opens Request detail.", "Data: a Requests source fetches Leave request (OBJ_leave_request) rows (dates, type, status) when the page opens; the list shows them.",
     "Data: a card opens Request detail, with the request's id as its page input.",
     "Check: light. Read the page back, fix every warning the write returns, then open the web preview once and see the real rows and values. Leave request has no rows: add up to 3, named ZZ_LOOP_build_requests_1 and on, and list each in notes as test row: <object id> <record id> <name>.", "Drafts only: no publish.", "Read back: the page outline and its sources."] }]
```

```markdown
# Field Leave
## Requested outcome
Field agents see and make their leave requests on the phone.
## Touches
- app · Field Leave · new
## Contract
- app look · Field Leave: none because a mobile app keeps the tenant's theme
## Ready when
- Requests lists every request of the signed-in agent, newest first.
## Assumptions
- Check this: a page builder may add up to 3 ZZ_LOOP_build_ rows to an empty object to see its page with data.
```

## Done when

The proof holds `tasks` and `spec`, the full path of each, and `count`, the number of tasks.

## If it fails

- What a page needs is in no piece's draft and not in the cache: ask the person once whether to add it as a piece.

## Know this

- A page builder checks its own page with its light `Check:` line: no simulator checks it with checks off.

## Do not

- Run impact, page-plan, loading-plan or tasks, write job, design or loading lines, or propose the plan.
