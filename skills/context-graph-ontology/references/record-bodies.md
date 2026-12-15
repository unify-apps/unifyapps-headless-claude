# Record bodies

The body each write takes. Every one is a record of one of the Ontology types, written with
`save_entity_records` on the **`object`** server, so `describe_entity` is the authority on the keys
and this page is orientation. Read the live record first and copy the shape of one the model already
has.

## Contents

- The model — `UnifiedEntityModel`
- A source system
- An entity — `UnifiedEntity`
- A field of an entity
- An entity relationship
- Rules on a model with no graph

## The model — `UnifiedEntityModel`

| Key | Type | Notes |
|---|---|---|
| `name` | string | Required. It is what the model list and every picker show. |
| `description` | string | Optional. |
| `modelConnections` | array | The model's source systems. One `{connectionId, appName}` per connection. |
| `tags` | array | Optional. |
| `projectId` | number | Only when the model belongs to a project. |

A create is `{ op: 'create', properties }`. A change is
`{ op: 'update', id, expectedVersion, operations }`, with the record's id under `id` (a `recordId`
key is refused) and the version you read, and one operation per key: `SET` for a value, `ADD_TO_SET` to add one entry to `modelConnections`,
`REMOVE_FROM_SET` to take one out. An `update` reads the record and merges, so a key the edit does
not name keeps its value.

## A source system

A source system is one entry of `modelConnections`, not a record of its own:

- Add one: `{ field: 'modelConnections', type: 'ADD_TO_SET', values: [{ connectionId, appName }] }`.
- Remove one: the same with `REMOVE_FROM_SET`.
- Both keys are given, as the Sources screen writes them. `appName` is the connection's app, such as
  `postgres`: ask the `CONNECTION` lookup for it in `fields`, because it is left out otherwise. A source has no name of its own: the list
  shows the connection's name, so renaming a source is a change to the connection.

## An entity — `UnifiedEntity`

| Key | Type | Notes |
|---|---|---|
| `name` | string | Required. It becomes the storage type behind the entity, so treat it as permanent. |
| `modelId` | string | Required. The model's id. |
| `description` | string | Optional. |
| `iconUrl` | string | Optional. |
| `tagIds` | array | The Entities screen adds `MDM_GENERATED` on every create and hides it in its tag list. |
| `fieldMappings` | array | The entity's fields. See below. |
| `entityStoreDetails` | object | The storage behind the entity, filled by the platform. |
| `survivorship` | object | Which source's value wins. A new entity gets `RECENCY`. |
| `recordTitleFormat` | string | How a record's title reads, `{{ mdm.field.<prop> }}`. |
| `captureReporting` | boolean | Whether the entity's rows reach analytics. |
| `timeSeries`, `scdType2Enabled`, `auditable` | boolean | Entity settings; `scdType2Enabled` is fixed once the entity exists. |

Its records are rows of the storage type the entity created: read them with `get_entity_records` and
`entityType` = the entity id.

## A field of an entity

A field is one item of `fieldMappings`, of the shape `UnifiedEntityFieldMapping`. The keys a write
usually sets:

| Key | Type | Notes |
|---|---|---|
| `fieldName` | string | The field's name. |
| `label` | string | What the field is called to a person. |
| `description` | string | Optional. |
| `fieldType`, `type` | string | The field's type. Read a live mapping of the kind you need rather than guessing the value. |
| `primaryKey` | boolean | The entity's primary key. One per entity, and it must be `required: true`. |
| `required` | boolean | Whether a record must carry it. |
| `filterable`, `searchable`, `sortable` | boolean | What the platform may do with the field. |
| `sourceConnectionId`, `sourceEntityId`, `sourceFieldName`, `appName` | string | Where the value comes from. |
| `timestampField`, `eventNameField` | boolean | Time-series and event markers. |
| `defaultValue` | any | Filled when a record carries nothing. |
| `nestedFieldMappings` | array | Sub-fields of an object or list-of-objects field. |
| `formula`, `lookup` | string / object | A computed value, or a value read from another entity. |
| `tagIds`, `classificationIds` | array | Optional. |

Add one field with an `update` edit whose operation is `{ field: 'fieldMappings', type: 'ADD_TO_SET',
values: [ <one field mapping> ] }` — `ADD_TO_SET` takes a whole mapping, as the Fields screen does. Change or remove one and it is a `SET`
of the whole list, because `REMOVE_FROM_SET` does not work on this key: read the entity, edit the one
item, write the list back. Read the entity again afterwards and check the field is there.

## An entity relationship

One tool, on the **`context-graph`** server. It takes the model as `modelId`, or as the `graphId` of
a graph over it, never both, and these keys as the relationship body:
`name`, `primaryEntityId`, `associatedEntityId`, `relationshipType`, `primaryField`,
`associatedField`.

| Key | What it is |
|---|---|
| `primaryEntityId`, `associatedEntityId` | The two entities of the model, by their unified entity ids. |
| `primaryField`, `associatedField` | The field on each side the join uses. Both must be real fields of their entity. |
| `relationshipType` | `ONE_TO_ONE`, `ONE_TO_MANY`, `MANY_TO_ONE` or `MANY_TO_MANY`, named primary side first. |
| `name` | What the relationship is called, as the Relationships tab shows it. |

Without `relationshipId` it creates; a create missing any of these six is refused before anything is
written. With `relationshipId` and `expectedVersion` it changes the fields given and reads the
relationship back. Each relationship is stored once — the reverse row is the same edge read backwards
— so a list showing one row per pair is complete.

## Rules on a model with no graph

The `context-graph` node tools need a graph over the model. With none, the same bodies go through
`save_entity_records` on the **`object`** server; `context-graph-mdm` § rules gives the bodies, and
the strategy is still the person's.

- **Survivorship:** an `update` of the `UnifiedEntity`, `{ field: 'survivorship', type: 'SET',
  values: [{ defaultStrategy: { name }, customEnabled, survivorshipRules }] }`, with the entity's
  `expectedVersion`. A new entity starts on `RECENCY`.
- **A data-quality rule:** a `create` of a `DataQualityConfig` record: `name`, `type` (`VALIDATION`,
  `CLEANSING` or `ENRICHMENT`), `unifiedEntityId` (the entity), `enabled`, and for `VALIDATION` a
  `validationRule` and a `postQualityAction`. Read the entity's rules back with
  `get_entity_records`, `entityType` `DataQualityConfig` and a `where` on `unifiedEntityId`.
