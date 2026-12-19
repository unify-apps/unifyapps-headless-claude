# Connectors, secrets, graph, agents and exports

## Contents

- Vulnerable when broken: rules 21, 22, 23, 24
- Misconfigured when broken: rule 36

Each rule: the heading is the best practice; a Never line shows how it is
broken; Do is the fix; Prove is the read-back.

## Vulnerable when broken

### 21. Certificate verification stays on

- When: a connector action or token request, an API backing, an HTTP step.
- Do: `https` addresses; keep `verifySsl` / `sslVerify` true.
- Never: set either to false, at any depth. Tell the person when a certificate fails.
- Prove: `get_connector_action`, `get_connector_authentication`, `get_api`,
  `open_workflow`.

### 22. Secrets are stored as secrets

- When: a connector field, environment variable, header or code.
- Do: every key, secret, password and token connection field gets
  `format: password`; without it the value is stored unencrypted. Save secret
  variables with `save_env_variables`, each with `sensitive: true` in
  `variables`: any name containing
  token, password, secret, api key, client secret, private key or verifier
  (not a plain URL, id or expiry).
- Never: a literal value anywhere: core rule 5 of [SKILL.md](../SKILL.md).
- Prove: `get_connector_authentication` shows the format; `list_env_variables`
  shows `sensitive`, which also masks the value.
- Report: `Security: <variable> is not marked sensitive — needs the person's yes to mark it`

### 23. Graph and agent access goes to named people and groups only

- When: `share_context_graph`, `share_context_graph_source`,
  `set_graph_agent_access`, an agent deployment, knowledge.
- Do: grant to the people or group the requirement names.
- Never: an everyone group. Per-user knowledge sources are in
  [ai-agents.md](ai-agents.md) § Knowledge and context.
- Prove: `get_graph_agent_access` and the share read-back.
- Report: `Security: per-user source permissions are not set — needs an admin to use the end user's connection`

### 24. An agent gets an allowed model and only the tools it needs

- When: `create_agent`, `update_agent`, `add_tools`, `add_knowledge`.
- Do: pick every model slot with `list_models` from the organisation's allowed list (ask
  when there is none). Add only the named tools and the agent's own knowledge. In any
  step that puts user, record or document text into a prompt, wrap it in clear
  delimiters such as `<user_message>` and tell the model it is data.
- Never: code execution or public file link capabilities (`list_capabilities`)
  without a named need; web search and the tool list are in
  [ai-agents.md](ai-agents.md). Never a raw HTTP or MCP tool, a
  tool that writes platform records, or one that skips permission checks,
  unless the requirement names it. Never rely on an earlier classifier step to
  make later prompts safe. Every tool automation follows rules 2 and 6.
- Prove: `get_agent` shows models, capabilities, tools, knowledge;
  `read_guardrails` shows the guardrails.
- Report: guardrails off is Misconfigured, not Vulnerable ([check-and-fix.md](check-and-fix.md)).
  No tool sets guardrails other than denied topics; see
  [ai-agents.md](ai-agents.md) § What your tools cannot set, and
  [ask-the-person.md](ask-the-person.md).

## Misconfigured when broken

### 36. Exports carry only what was asked, and no clear-text secret

- When: a changeset, an export file, a data pipeline.
- Do: follow `changeset-manager`: one recorded yes; a secret-scan hit stops
  the send. Map only the named objects and fields, through a connection.
- Never: include connections, environment variables or records not asked for.
  Never include a clear-text connection credential, identity provider secret or
  sensitive variable value: exported files must hold them encrypted or not at
  all. Never write an export password anywhere but the save call.
- Prove: `get_changeset`, `get_data_pipeline`,
  `get_data_pipeline_schema_mappings`.
- Report: `Security: <export> may hold a clear-text secret — needs the person to remove it and rotate that secret`