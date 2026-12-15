# acceptance: steps that save

Read before you queue an `acceptance` or `realtime` line whose steps save records. A test runner holds no
object tool, so this session prepares the data, and puts it back.

1. **A record of the run's own.** The steps run on a seeded record named `ZZ_LOOP_build_<what>`
   ([seed](../../../loop-kit/app/test-data/references/seed.md)), or on the profile's fixture
   (`fixtures.recordFreshData`), never on a shared record. None can be made: the line is not queued, and it is
   `failed` with `not checked (no record of its own)`.
2. **Undo entries first.** Read live each field the steps change (the `Writes:` and `Effects:` lines name them)
   and log it with `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/run/data-undo.mjs" add`, as the
   [undo log](../../../loop-kit/app/test-data/references/undo-log.md) says. Put the entry ids in the request's
   `--note`.
3. **What the run allows.** The steps' `Writes:` line copies the `Checks save:` line under `## For the yes`.
   Steps that save more than it names are refused by the runner; change the steps, never the line.
4. **A message.** A step that sends an email or a notification sends it to the test recipient `## For the yes`
   names, never to a real address.
5. **Putting it back** is the front door's cleanup step, which restores every open entry of the run's undo log:
   close none by hand.
6. **A discarded added item** is deleted, not left empty: a step that adds one and then discards it ends with the
   item gone, and its `create` entry closes on that read.
