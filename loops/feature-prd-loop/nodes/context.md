# context

**Job.** Read the whole app from the platform, cheaply, and write the index every later step cites.

## Do

1. Read the app as [context](../references/context.md) says: one `entity read --refresh`, then the compact `cache`
   views. They give every page with its block tree, every data source with the automation it calls, every event
   chain, every form field with its type and required flag, every object with its fields, links and indexes, every
   automation with its nodes and its trigger contract, the menu, and the declared edges.
2. **The budget rule binds.** One page is around 140 KB and a whole app around 900 KB, so this session reads the
   counts-and-names views only. One part of a page (a list's filter, a block's text, a binding) comes from its
   narrow view by name (context § The budget rule); only logic none of them explains goes to a subagent.
3. Write `F/context.md`: one line per page, object, automation and menu item, with the version each was read at.
4. Say one line: `Context: <p> pages, <o> objects, <a> automations read.` Then write the proof
   `R/<piece>/proofs/context.json`.

## Done when

```json
{ "context": "<F>/context.md", "pages": 12, "objects": 5, "automations": 7, "menu": 9, "refreshed": true }
```

## If it fails

- The refresh fails: say the real error in one line and stop (`R/stop.json`). The ripple reads the same cache, so
  a stale cache gives a wrong blast radius.

## Know this

- The ripple does not read `context.md`: it walks the solution's own wiring off the same cache. The refresh, not
  this file, makes the ripple correct.
- What the cache cannot answer (roles, runtime behaviour) is named in context.md § What the cache cannot answer:
  the targets and the look read those.

## Do not

- Do not read the app page by page in this session: it runs out of room before it writes a word.
