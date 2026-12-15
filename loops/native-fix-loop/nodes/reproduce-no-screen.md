# reproduce: no screen

Read when the issue shows on no page: an email or a notification not sent, a scheduled or record-triggered
automation that fails, a sync that leaves records wrong. No device is reserved. `N` is
`node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs"`, written out in full
in every call.

1. **The automation.** From the words, the automations that could do it: `N cache wf <id>` for each (its trigger),
   `N impact automation <id> --change logic` for who calls it. More than one fits: one AskUserQuestion naming them.
   None fits: "I could not find what sends <words> in <app>: which automation, or when should it happen?"
2. **Its runs**, read-only: `mcp__plugin_ua_automation-code__list_workflow_runs` (its last five) and
   `mcp__plugin_ua_automation-code__inspect_workflow_run` on the run that should have done it. A failed or wrong run
   is reproduced; its run id is the evidence.
3. **No run to read**: a test run with the failing input on seed records, through a read-only brief to
   `ua:automation-agent` (`trigger_workflow_run`, `runType: "workflow_test"`), its seed records in the undo log.
4. **The cause**: the run's failed step or wrong value, layer by layer as the
   [reproduce stage](../../../loop-kit/nodes/stages/reproduce.md) § 4 says.
5. **The steps file** `R/<piece>/repro/<issue id>/steps.md` as the [reproduce stage](../../../loop-kit/nodes/stages/reproduce.md) § No screen shows (`Platform: none
   (background)`, `Trigger:`, `Expect:`, `Seen:`), and the issue's `device` cell `run`.

The issue goes on like any other: its fix is an automation task, proven by its test runs before and after, with no
device replay and no sheet. Back to [reproduce](reproduce.md) step 6.
