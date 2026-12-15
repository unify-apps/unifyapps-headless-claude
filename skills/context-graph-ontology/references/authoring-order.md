# Authoring order

The order an Ontology model is authored in, the tool and server of each step, and what has to
exist before what. A step skipped and left for later fails quietly: an entity written before its
model saves with no parent and never appears on the model.

## Contents

- The model
- Source systems
- Entities and their fields
- Entity relationships
- Rules and survivorship
- What a model shares with its graphs

## The model

One `save_entity_records` call on the **`object`** server, `entityType` `UnifiedEntityModel`:

1. `describe_entity` with `entityType` `UnifiedEntityModel` first, so the write is built from the
   live keys rather than from this page.
2. Look for the model by name (`lookup_context_graph_entities`, `lookupType`
   `UNIFIED_ENTITY_MODEL`) before creating: a second model with the same name is a duplicate no tool
   removes.
3. `save_entity_records` with `dryRun: true`, then the same edit without it, then
   `get_entity_records` — by `ids` for the new record, or by `where` on `name` when the create
   answered no id. Take the id and version off that read.

## Source systems

The model's `modelConnections` holds its source systems, one `{connectionId, appName}` per
connection. Add one with an `update` edit and `ADD_TO_SET`, both keys given; remove one with
`REMOVE_FROM_SET`. An added key that is already present is not an error, and a source added twice is
one source.

The connection itself is not made here. A connection is created or changed by the main session on the
`connection` server (`connection-manager`). This skill only points the model at a connection that
exists; find it with `lookup_context_graph_entities`, `lookupType` `CONNECTION` and
`fields: ["name", "appName", "id"]`, and never invent one. Ask for `appName` by name: the lookup
leaves it out otherwise, and the source system needs it beside the id.

## Entities and their fields

An entity is `entityType` `UnifiedEntity`, with the model's id as `modelId`. It is one record, and
its fields are that record's `fieldMappings`.

1. Read the model's entities first: `get_entity_records` with `entityType` `UnifiedEntity` and a
   `where` on `modelId`, so an existing entity is an update rather than a second one.
2. Create each entity with a `name` the person agreed to. The name becomes the storage type behind
   the entity, which is why it is not renamed later.
3. Add fields with an `update` edit. `ADD_TO_SET` takes a whole field mapping, as the Fields screen
   does. A primary-key field must also be `required: true`: the platform refuses an optional primary
   key, and older entities still carry ones saved before that rule, so do not copy that pair as it is. Changing or removing one field is a `SET` of the whole `fieldMappings` list, because
   `REMOVE_FROM_SET` does not work on this key: read the list, change the one item, write the list
   back.
4. Read the entity back after every write and compare the fields you wrote against the read.

A field mapping an entity already carries is the best template for a new field: `get_entity_records`
one entity by `ids`, copy a mapping of the kind you need and change its name, label and type. Never
list entities without a `where` or `ids` to find one: each record comes back whole, both field
lists included, and two of them can fill a reply. The full key
list is in [record-bodies.md](record-bodies.md).

## Entity relationships

An entity relationship joins two entities of one model and hangs off the model, not off a graph node,
so it needs no node, no graph and no graph publish. On the **`context-graph`** server, both tools
take the model as `modelId`, or as the `graphId` of a graph over it, never both. A model authored
here has no graph over it, and no graph can be pointed at an existing model, so pass its `modelId`.

1. `list_context_graph_model_relationships` with `modelId` (or with `graphId`, where `nodeId` then
   narrows it to one node type's entity). Read before you write: a relationship that already joins
   the two entities is an edit, not a second one.
2. `save_context_graph_model_relationship` without `relationshipId` creates one. The screen's own
   requirements are all required: `name`, `primaryEntityId`, `associatedEntityId`, `primaryField`,
   `associatedField` and `relationshipType`. A create missing one is refused before anything is
   written.
3. With `relationshipId`, the same tool sends the fields given through the field-update endpoint and
   reads the relationship back. Pass the `expectedVersion` you read: one that moved since is refused.
4. Read the list again to prove the relationship. Each relationship is stored once; the reverse row
   is the same edge read backwards, so a list that shows one row per pair is complete.

Both entities must exist on the model first, and each `primaryField`/`associatedField` must be a real
field of its entity. A relationship the model cannot resolve is refused.

## Rules and survivorship

Which tools write them depends on whether a graph is built over the model.

- **A graph over the model:** the **`context-graph`** server's node tools, keyed on a graph id and a
  node id: `get_context_graph_node_survivorship` / `save_context_graph_node_survivorship` and
  `list_context_graph_node_data_quality_rules` / `save_context_graph_node_data_quality_rule` /
  `delete_context_graph_node_data_quality_rule`.
- **No graph over the model:** `save_entity_records` on the **`object`** server. Survivorship is a
  `SET` of the entity's `survivorship` key; a data-quality rule is a `DataQualityConfig` record whose
  `unifiedEntityId` is the entity. [record-bodies.md](record-bodies.md) § Rules on a model with no
  graph has both. There is no delete for a rule on this route: say so and leave it to the person.

The bodies, the allowed values and the flow are `context-graph-mdm` and
`context-graph-mdm/references/rules.md`; this skill does not repeat them. Two facts belong here:

- **The strategy is the person's, chosen per model.** Ask which strategy the model gets and write
  the answer you were given. Do not infer one from the data, from another model, or from a default.
- Rules live on the Ontology entity behind the node, which every graph over the same model shares. A
  rule saved through one graph's node applies to every graph on that model, so say in the report
  which model it now applies to.

Matching rules, golden-record review and record staging are `context-graph-mdm`'s and are not part
of this skill.

## What a model shares with its graphs

A model is not a private copy inside one graph. Every graph built over it shares its entities, their
fields and their rules, and a change here reaches them all. Before changing an entity that already
has records, read the graphs over the model (`get_context_graph`, `unifiedEntityModelId`) and say in
the report what the change reaches. A model is never deleted through these tools: say so and leave it
to the person in the platform screens.
