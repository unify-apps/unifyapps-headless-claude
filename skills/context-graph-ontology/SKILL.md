---
name: context-graph-ontology
description: "Only for the graph-agent builder agent. Authors the Ontology model behind a context graph: creates or renames the model, adds a source system to it, creates the model's entities with their typed fields, and creates or edits the entity relationships. Also says which tool sets each model's data-quality rules and survivorship, and that the person chooses each of those strategies per model. Use when a model, a source system, an entity, an entity field or an entity relationship must be created or changed, or when a rule or survivorship must be set on a model."
user-invocable: false
---

# Context graph ontology

The Ontology model is the data model a context graph is built on: the source systems that feed it,
the entities in it and the typed fields of each. A graph's own node types and edges are the graph
layer over that model; `context-graph-sources` builds those. This skill authors the model itself.

Two MCP servers are used, and they are not interchangeable. The model, its source systems, its
entities and its fields are records, written with `save_entity_records` on the **`object`** server.
The rules, and the entity relationships of the model, are on the **`context-graph`** server.
`describe_entity`, `get_records` and `apply_record_edits` are served on both routes, but only the
`object` copy of `describe_entity` knows the Ontology record types, so read types there.

Data-quality rules and survivorship are in scope here only as an instruction: their bodies and their
flow are `context-graph-mdm`, and the strategy is the person's choice, never yours. Matching rules,
golden-record review and record staging stay with that skill and are not repeated here.

## Contents

- [references/authoring-order.md](references/authoring-order.md) — the order to author a model in, the tool and server of each step, and what has to exist before what.
- [references/record-bodies.md](references/record-bodies.md) — the body each write takes: the model, a source system, an entity, its fields, and an entity relationship.

## Before you start

- Find the model before you write one: `lookup_context_graph_entities` with `lookupType`
  `UNIFIED_ENTITY_MODEL` and the `query` the person used, or `get_entity_records` with
  `entityType` `UnifiedEntityModel` and a `where` on the name. A model the tenant already has is an
  update, never a second model.
- Ask the person which model the change is for when the task names none. A model is theirs to
  choose, and a rule or a survivorship written on the wrong one reaches every graph over it.
- A graph's `get_context_graph` read carries `unifiedEntityModelId`: that is the model the graph is
  over, and the id the rule and relationship tools resolve from the graph themselves.
- Read the live record before every write and read it back after, as every task here requires.

## Tools

| Task | Tool | Server |
|---|---|---|
| Say what a record type takes | `describe_entity` | `object` |
| Read an Ontology record | `get_entity_records` | `object` |
| Create or change an Ontology record | `save_entity_records` | `object` |
| Find a model by name | `lookup_context_graph_entities` | `context-graph` |
| Read a model's entity relationships | `list_context_graph_model_relationships` | `context-graph` |
| Create or change one entity relationship | `save_context_graph_model_relationship` | `context-graph` |
| Set survivorship, model with a graph over it | `get_context_graph_node_survivorship`, `save_context_graph_node_survivorship` | `context-graph` |
| Set data-quality rules, model with a graph over it | `list_context_graph_node_data_quality_rules`, `save_context_graph_node_data_quality_rule`, `delete_context_graph_node_data_quality_rule` | `context-graph` |
| Set survivorship or a data-quality rule, model with no graph | `save_entity_records` (`UnifiedEntity` `survivorship`, `DataQualityConfig`) | `object` |

The one verb that writes a record is `save_entity_records` with `entityType` and `edits`: `create`
with `properties`, `update` with `operations` (`SET`, `UNSET`, `ADD_TO_SET`, `REMOVE_FROM_SET`).
It never deletes, by design. Run it with `dryRun` first, then read the record back.

Every other Ontology task is one of those records, named by `entityType`:
`UnifiedEntityModel` is the model, `UnifiedEntity` is an entity in it, and an entity's typed fields
are its `fieldMappings` (also called UnifiedEntityFieldMapping).
The bodies are in [references/record-bodies.md](references/record-bodies.md).

## Flow

1. **Settle the model.** Name it, or find it by name. Creating one is
   `save_entity_records` with `entityType` `UnifiedEntityModel`; read it back for its id and version.
2. **Add its source systems**, one entry per connection, as
   [references/record-bodies.md](references/record-bodies.md) § Source system says. A source system
   has no name of its own: the model shows the connection's name, so renaming one is a change to the
   connection, which is the main session's `connection-manager` task, not this skill's.
3. **Create the entities** with `entityType` `UnifiedEntity`, each with its `modelId`. An entity's
   name becomes the storage type behind it, so choose it with the person and do not rename it later.
4. **Add each entity's fields** in `fieldMappings`, one field mapping per field. Read the live shape
   with `describe_entity` before you write one, and copy an existing entity's mapping when the field
   is of a kind the model already has.
5. **Create the entity relationships.** A relationship joins two entities of the model and lives on
   the model, so it needs no node and no graph: read the model's relationships first, then save,
   then read back. Name the model with `modelId`. A model built here has no graph over it, and a
   graph never adopts an existing model: every new graph gets a model of its own. Pass `graphId`
   instead only when the model is a graph's own, read off its `unifiedEntityModelId`.
6. **Set the rules, on the person's word.** Data-quality rules and survivorship are chosen **by the
   person, per model**. Ask which strategy each model gets and take that answer; never pick one, and
   never carry one model's choice to another. The rule bodies, the allowed strategies and the flow
   are in `context-graph-mdm`. The node tools need a graph over the model; a model with no graph
   takes the same bodies as records on the `object` server, as
   [references/record-bodies.md](references/record-bodies.md) § Rules on a model with no graph says.

## Rules

- **The rule strategy is the person's.** Ask before you set survivorship or a data-quality rule, per
  model, and say in the report which model the answer was for. An agent that chooses a strategy has
  changed how records merge for every graph over that model.
- **Only data-quality rules and survivorship are this pass's rules.** Matching rules, golden-record
  staging and the review queue stay with `context-graph-mdm`; do not set a match rule here.
- **Reuse, never duplicate.** Every operation above already has a tool. Do not build an automation,
  a script or a second path to reach one, and do not ask for a new tool. The `object` route the
  Tools table gives for a model with no graph is that model's tool, not a second path.
- **A platform gap is reported, not worked around.** Some model changes have no tool — a model or an
  entity cannot be deleted through these tools. Say so in one line and leave it; the person does that
  in the platform screens.
- **Two writes to one record are two versions.** A record read before a write is stale after it: read
  the record again for its new version before the next write to it.
- A refusal naming the tenant's tool permission, or a module the tenant has off, is not a tool error:
  report that line and make no more calls for that task.
- Report each write as a quoted `readBack` line from the record read after it, never from the write
  response, and put anything the read did not show under `unverified`.
