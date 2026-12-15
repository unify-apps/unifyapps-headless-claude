# design

**Job.** Design the new object or the field change before the yes (keys, required, unique, picklists, indexes),
so the yes names only fields the platform keeps as written.

## Do

1. Load `ua:object-schema-designer` with the Skill tool.
2. Give it the ask, `R/<piece>/reads.md` (the snapshot and the file facts, when those steps ran), and the team's past
   decisions on these objects from `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" memory get`.
3. Write `R/<piece>/design.md`, one part per object:
   - a new object: its name, its key, and every field with its type, required, unique and picklist values; its
     indexes; its links to other objects;
   - a change: only the fields added, retyped or removed, each with before → after, and the indexes changed.
4. A retype or a removed field on an object with rows: say what happens to the stored values, from the sample
   (`12 of 20 sample values are dates as text; they convert`). When the reads cannot settle it, it is the data
   rule approve asks.

## Done when

The proof: `{ "design": "R/<piece>/design.md", "objects": ["<object name>", …] }`, written to `R/<piece>/proofs/design.json`.

## If it fails

The designer needs a fact no read gave (which field is the key, a picklist's values): write it as one choice
for approve to ask, with the options the reads suggest, and design the rest.

## Know this

- A field name is what automations and pages bind to; renaming one later breaks them. Pick names the ask and
  the file already use.
- A field removed is a delete: it happens in the `deletes` step with the person's yes, never in a build task.

## Do not

- Build anything, or write to the tenant.
- Load `object-storage-manager`: it belongs to the builder.
