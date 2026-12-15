# The brief

`R/<piece>/brief.md`, written by the `plan` step from the reads before the piece's approve. Approve says it (and shows it
for a yes when the person asked to see the plans), and every later step of the piece reads it. A part the reads could not settle becomes the one data rule the yes
asks, and its answer replaces it here.

```markdown
# <goal in a few words>

Given: <one line: what the ask already said — the objects, the file, the rows, the rule>

## Goal
<what changes, in the person's words>

## Target
| Object | Key | Fields now | Rows now | Change |
| --- | --- | --- | --- | --- |
| <name> | <object id> | <n> | <total> | <add field x (type), retype y text → date, load n rows, …> |

Source files: <file · rows · columns · likely key · repeated columns · empty columns · columns whose type differs>

## Rules
- <how rows match: by which key; what wins on a difference; which rows are kept>

## Out of scope
- <what the ask did not ask for and the piece leaves alone>

## Used by
<n> automations, <n> pages and <n> code apps read or write these objects (dependents.md); not checked: <what the search could not reach>

## Done when
| Item | Check |
| --- | --- |
| <object> | its fields read back with the change, and no other field changed |
| <rows> | the row count equals the source, and <n> of <n> match by key |
| <user> | the value reads back on the user |

## Expected deletes
<none, or: the fields, rows or objects the job removes, with counts>

## For the yes
<the one data rule the reads could not settle, with options drawn from them; or none>

## Ready when
- <each observable result; a `deploy <automation>` line per automation a move repoints; or none>

## Repoints and loads
- <each automation, page or code app this piece repoints after a move, and a batch load, each a task of this piece's own plan; or none>

## Assumptions
- <each choice made without asking, and why>
```

A small ask (one object, no rows from elsewhere, nothing uses it) fills Goal, Target and Done when.
