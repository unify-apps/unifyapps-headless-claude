---
user-invocable: false
name: data-pipelines
description: "Only for the data-agent builder agent. Builds, reads, changes, deploys and deletes UnifyApps Data Pipelines (the Pipelines screen): a pipeline copies objects from a source connection into a destination connection through schema mappings. Load it to create a pipeline, map source objects and fields to destination ones, deploy, pause, resume or restart a pipeline, read its deployment state and history, test or replay an event, or find out why a pipeline will not deploy."
---

## Rules that hold for every task

- **Every id comes from a read.** Pipeline, connection, object and deployment ids
  come from a tool answer in this session, never from memory or a guess.
- **A deploy, a restart and an event replay write into the destination system.**
  Run one only for a pipeline the task names.
- **Starting a copy over needs the person's yes.** `action: "deploy_and_restart"`
  and `forceRestart: true` re-copy data. Use one only when the task says to start
  over; otherwise report `needs_confirmation` and say why.
- **Never guess a source settings value.** A connector's settings form (a
  Redshift `serverTimeZone`, a file delimiter) decides how the source's data is
  read, so a wrong value corrupts every copied row. When the task does not give
  one, ask the person (`needs_confirmation` in a builder), never pick a default.
- **A refusal sends nothing.** Every refusal below answers `ok: false` with a
  `code`. Do what its row says. A code not in this skill: report the task `failed`
  with the tool's answer, word for word.
- **Unticking an object that has mappings deletes them.** `select_data_pipeline_objects`
  refuses it with `DESELECT_DROPS_MAPPINGS`. Call again with `forceUpdate: true`
  only when the task says to drop those mappings; otherwise report
  `needs_confirmation` with the objects it names.

## What a data pipeline is

A **data pipeline** copies records from a **source connection** into a
**destination connection**, continuously or on a schedule. It lives on the
Pipelines screen of a workspace.

- **Selected objects.** The source objects the pipeline copies (tables,
  entities). Each one is a *pipeline object* with its own `pipelineObjectId` and
  `version`. A mapping can only start from a selected object.
- **Schema mappings.** One mapping sends one selected source object into one
  destination object, with `fieldMappings` pairing source fields with destination
  fields. A source object can feed several destinations.
- **Replicate source.** An object (or the whole pipeline) can be set to copy its
  source schema as it is. Such an object takes no hand-made mapping.
- **Version.** Every save of the configuration bumps `version`. A deploy always
  deploys the latest saved version, and the live copy keeps running the version it
  was deployed with until the next deploy.
- **Deployment.** A deployed pipeline has a running copy. Its live state is
  `deployment` on `get_data_pipeline` and `list_data_pipelines`:
  - `isRunning`: deployed or scheduled. The list shows it as Live.
  - `isTransient`: a deploy or restart is still being applied.
  - `isResumable`: a stopped copy can continue from where it stopped.
  - `state`: the raw state, null for a pipeline never deployed (Draft).

## The data-pipeline MCP server

Every tool here is an MCP tool on the `data-pipeline` server. **No tool takes
`host`**: the tenant is the signed-in session. Each tool sends the same requests,
with the same rules, as the Pipelines screens. Do not change pipelines another
way.

| Job | Tool |
|---|---|
| Find pipelines, with their live state | `list_data_pipelines` (`name`, `limit`, `offset`) |
| Read one pipeline whole | `get_data_pipeline` |
| Create | `create_data_pipeline` (`pipeline.projectId` for a workspace; `mdmModelId` for a pipeline fed from an ontology model) |
| Change the configuration | `update_data_pipeline` |
| Copy | `clone_data_pipeline` |
| Delete | `delete_data_pipeline` (a dry run unless `dryRun: false`; asks the person first) |
| List the source objects the pipeline can select, with what is ticked | `list_data_pipeline_source_objects` (`query`, `folder`, `limit`, `offset`) |
| Tick or untick source objects | `select_data_pipeline_objects` (`add`, `remove`, `settings`) |
| Find a connection's objects, and their fields | `list_data_pipeline_objects`, `describe_data_pipeline_object` |
| Read the mappings (a summary; `full: true` for whole ones) and the selected objects | `get_data_pipeline_schema_mappings` |
| Add, replace or drop mappings | `update_data_pipeline_schema_mappings` (`set`, `remove`) |
| Deploy the latest saved version | `deploy_data_pipeline` (`action`) |
| Pause, resume, restart | `undeploy_data_pipeline`, `redeploy_data_pipeline` |
| Past deployments, and what one ran | `get_data_pipeline_deployment_history`, `get_data_pipeline_deployed_config` |
| The events a pipeline reported (failed by default), with their ids and reasons | `list_data_pipeline_events` (`status`, `sourceObjectId`, `destinationObjectId`) |
| Try an event, or send one again | `test_data_pipeline_event`, `replay_data_pipeline_event` |

## Building a pipeline, in order

1. **Create it** with `create_data_pipeline`: a name, the source and destination
   connection ids (`mcp__plugin_ua_connection__list_connections` finds them).
2. **Select the source objects.** `list_data_pipeline_source_objects` lists what the
   Objects tab's picker shows, each with `objectId`, `level` and `selected`. Pass the
   ones the task needs to `select_data_pipeline_objects` as `add` (each `objectId`
   with its `level`); `remove` unticks. A row with `childLookupRequest` is a folder:
   list it with `folder: {childLookupRequest, level}`. Some source connectors show a
   settings form beside the picker: the first selection on such a pipeline answers
   `SETTINGS_REQUIRED` with the form's schema, and the call takes the values as
   `settings` (later saves reuse them). Read back with
   `get_data_pipeline_schema_mappings`: the objects appear under `selectedObjects`.
3. **Find the destination objects and fields** with `list_data_pipeline_objects`
   and `describe_data_pipeline_object` on the destination connection.
4. **Map** with `update_data_pipeline_schema_mappings`. To change a saved
   mapping, first read it whole: `get_data_pipeline_schema_mappings` with
   `full: true` and `sourceObjectIds` naming only the objects you change (whole
   mappings are very large). `set` holds whole
   mappings (`sourceObjectId`, `destinationObjectId`, `fieldMappings`). One with
   the same two ends as a saved mapping replaces it; any other is added. `remove`
   names mappings to drop. Each field pair takes `sourceField` and `destinationField`
   whole, as `describe_data_pipeline_object` answers them (`id`, `name`,
   `dataTypeInfo`); a pair without its `sourceField` is refused. The tool reads each
   object's id and version itself, just
   before it saves, and sends every touched object with all its mappings, as the
   schema editor does.
5. **Deploy** with `deploy_data_pipeline`.
6. **Prove it**: a deploy, restart or pause takes up to about 4 minutes to
   settle, and the tool waits for it: UnifyApps Headless reads the pipeline
   every 30 seconds, for up to 6 minutes, and adds a `settle` part to the
   answer (`settled`, `isRunning`, `status`, `afterSeconds`). `settled: true`
   with `isRunning: true` proves a deploy; read `get_data_pipeline` once more
   for the record. `settled: false`: do not send the change again; report the
   task `done` with the tool's answer, and say the live state was still
   settling. Do not poll, and do not use `sleep`.

## Deploying, pausing and restarting

`deploy_data_pipeline` deploys the latest saved version, the way the screen's
Deploy button and menu do:

- A first deploy sends the version.
- `action: "deploy"` (the default) on a pipeline deployed before resumes the
  running copy from where it stopped.
- `action: "deploy_and_restart"` starts the copy over from the beginning
  (see the rules at the top).

It refuses, with nothing sent:

| Code | Why | What to do |
|---|---|---|
| `NOT_READY_TO_DEPLOY` | No selected object, no mapping, or no field mapped to a destination field | Map at least one field, or report the missing objects |
| `DEPLOYMENT_IN_PROGRESS` | A deploy, pause or restart is still being applied | Read `get_data_pipeline` once; if still `isTransient`, report it and do not send again |
| `LATEST_VERSION_ALREADY_DEPLOYED` | The live copy already runs the latest version | Nothing to deploy. To start over, `redeploy_data_pipeline` with `forceRestart: true` |
| `NOT_RESUMABLE` | The copy cannot resume (the reason is in the error) | `needs_confirmation`, quoting the reason: `deploy_and_restart` starts over |

**Deploy once per change.** A deploy saves the pipeline itself as it records
the deployment, so its `version` moves past the deployed `pipelineVersion` with
no change of yours, and `LATEST_VERSION_ALREADY_DEPLOYED` no longer catches a
second deploy: it is sent, and it replaces the live copy. Deploy again only
after a configuration or mapping change the task made; to run the deployed
version again, use `redeploy_data_pipeline`.

**Pause** is `undeploy_data_pipeline` with no `forceStop`. **Resume** after a
pause is `redeploy_data_pipeline` with no `forceRestart`. **Restart** on the
deployed version is `redeploy_data_pipeline` with `forceRestart: true`. They
offer only what the pipeline list and deploy menu offer, and refuse with nothing
sent:

| Code | Tool | Why | What to do |
|---|---|---|---|
| `NOT_RUNNING` | undeploy | The copy is not running | Nothing to pause |
| `ALREADY_RUNNING` | redeploy, no `forceRestart` | The copy is running | Nothing to resume. Restart only when the task says to start over |
| `NOT_RESUMABLE` | redeploy, no `forceRestart` | The stopped copy cannot continue | `needs_confirmation`, quoting the reason: a restart starts over |
| `NOT_DEPLOYED` | redeploy | Never deployed | Deploy it first |
| `NOT_READY_TO_DEPLOY` | redeploy with `forceRestart` | Not ready, as for a deploy | See the deploy refusals |
| `DEPLOYMENT_IN_PROGRESS` | both | A deploy, pause or restart is still being applied | Read `get_data_pipeline` once; if still `isTransient`, report it |
| `PLATFORM_DECLINED` | undeploy | The platform answered `false` | Report the task `failed` |

## Changing the configuration

`update_data_pipeline` stores the whole configuration, as the editor holds it.

- **Read first and send everything back.** Read with `get_data_pipeline`, change
  only what the task names, and send the whole configuration. A field you leave out
  is stored empty. Drop `deployment` from what you send: it is a reading, not a
  setting.
- **Version.** Pass `expectedVersion`: the `version` your `get_data_pipeline`
  read answered. An update without it is refused before it is sent. When the
  platform refuses it because the version moved, someone saved in between: read
  again and redo the change on the new version. Never retry the old body.
- **Settings** live under `settings` (for example `settings.isAutomapperDisabled`,
  `settings.autoRetry`). The screens write the schedule as
  `settings.operatingSchedule` *(unverified whether the top-level
  `operatingSchedule` does anything)*.
- A saved change reaches the running copy only on the next deploy.

## Mappings: rules and traps

- **Only selected objects.** A `sourceObjectId` that is not selected is refused
  with `OBJECT_NOT_SELECTED`.
- **Replicate-source objects take no mapping.** Refused with
  `OBJECT_REPLICATES_SOURCE`, as the editor disables them.
- **Removing a mapping that is not saved** is refused with `MAPPING_NOT_FOUND`.
- **A pipeline with no source connection** has no objects to map: refused with
  `NO_SOURCE_CONNECTION`. Set `sourceConnectionId` with `update_data_pipeline`
  first.
- **Violations are warnings.** The answer carries `violationCount` and
  `violationsBySourceObjectId`, counted as the editor counts them. The save has
  landed even when the count is above 0. Fix what they name, or report them.
- **A change that changes nothing** saves nothing and answers `saved: 0`.
- A field that a transformation creates appears as a source field only on the
  screen. No tool builds transformations yet.

## Selecting source objects: refusals

`select_data_pipeline_objects` sends the whole selection the way the Objects tab's
Save does. It refuses, with nothing sent:

| Code | Why | What to do |
|---|---|---|
| `EMPTY_SELECTION` | A pipeline with nothing selected yet needs at least one object | Put the objects in `add` |
| `OBJECT_ALREADY_SELECTED` | An `add` names a ticked object | Leave it out |
| `OBJECT_NOT_SELECTED` | A `remove` names an object not ticked | Leave it out |
| `SETTINGS_REQUIRED` | The connector's settings form has a required value unset | Ask the person for it when the task does not give it, then pass it in `settings` |
| `SETTINGS_NOT_ACCEPTED` | The connector has no settings form | Leave `settings` out |
| `NO_SOURCE_CONNECTION` | The pipeline has no source connection | Set `sourceConnectionId` with `update_data_pipeline` first |

The platform refuses one more, `DESELECT_DROPS_MAPPINGS`, when an unticked object
still has mappings (see the rules at the top). A call that changes nothing answers
`saved: 0`.

## Events

- **Why rows did not arrive.** `list_data_pipeline_events` lists what the
  pipeline reported, newest first: `status` FAILED (the default), SUCCESS or
  SKIPPED, each with `eventId`, `statusCode`, `reason`, both object ids and
  `syncPhase` (SNAPSHOT for the first copy, REALTIME after). `totalHits` is the
  count the Pipelines screen shows. Quote a failure's `reason` in the report.
- **Replay** sends one failed event to the destination again, so it writes into
  the destination system. Never replay unless the task names the pipeline and
  the event. Take `eventId` and `destinationObjectId` from a FAILED row of
  `list_data_pipeline_events`: a successful event keeps no copy of its source
  record, and its replay is refused ("Require non null event data"). The replay
  answers `true` once accepted; no tool reads what it wrote.
- **Test** (`test_data_pipeline_event`) takes `event` as one flat record, field
  id to value (`{"ID": 1, "NAME": "Ada"}`), and answers what the destination
  would receive, writing nothing. The platform answers it with HTTP 500 `event
  is null` for every record (a backend fault in the data-pipeline service). Send
  it once; on that error, do not retry or change the record: report the test as
  `unverified`, naming the error.

## What no tool does yet

Build transformations, accept automap
suggestions, export or import a pipeline, restore an old version, and alerts.
Each is a person's job on the Pipelines screen. Say which in the report.

## Deleting

`delete_data_pipeline` is a dry run unless told otherwise: it deletes nothing and
answers the pipeline's `name`, `version` and live `deployment`. Show those to the
person. Only after their yes, call it again with `dryRun: false` and
`confirm: true`. Without `confirm` it answers `CONFIRM_REQUIRED` and deletes
nothing; a `false` from the platform answers `PLATFORM_DECLINED`.

## A call that timed out

A deploy, restart, pause, create, clone, save or replay that fails without the
platform's answer may still have landed. Read the pipeline before calling again,
or the write is made twice.

## Proof

Quote read-backs, never a write answer alone:

- **Configuration:** `get_data_pipeline` with the changed fields and the new
  `version`.
- **Selected objects:** `get_data_pipeline_schema_mappings`, its `selectedObjects`.
- **Mappings:** `get_data_pipeline_schema_mappings`, the mapping and its field
  pairs.
- **Deploy:** `get_data_pipeline` with `deployment.isRunning: true`.
- **Deploy history:** the new entry in `get_data_pipeline_deployment_history`.
