# When to check while building

## 1. Before the first write

1. List the components the task creates or changes.
2. Read only the references the "Reference files" table in
   [SKILL.md](../SKILL.md) names for them.
3. Note who may use each, and whether anything is public, takes a file, signs
   people in, calls outside, or manages users or roles. Those open a question in
   [ask-the-person.md](ask-the-person.md).

## 2. After each component

Read back only what you just wrote, and judge it with
[check-and-fix.md](check-and-fix.md). Fix anything vulnerable in that component
before starting what depends on it. Fix what is misconfigured by the end.

| Component | Read back with | Rules |
|---|---|---|
| Object | `get_objects` | 20, 40 |
| Role or team | `get_role_details`, `get_team_details` | 13-17, 31 |
| Page or data source | `get_data_sources`, permission read-back | 18, 19, 32 |
| App | `get_app_settings`, `get_app_sign_in_providers` | 26, 30, 38, 39 |
| Automation | `open_workflow` | 2-10, 33-35, 41 |
| API and access profile | `get_api_group`, `get_access_profile`, `get_api` | 1, 27-29 |
| Token or account flow | `open_workflow`, `get_policy` | 11, 12 |
| Connector or connection | `get_connector_authentication`, `get_connector_action` | 21, 22 |
| Env variable | `list_env_variables` | 22 |
| AI agent | `get_agent`, `read_guardrails` | 23, 24 |
| Code app | committed files, `get_code_app_settings` | 25, 26, 37, 38 |
| Graph, export, pipeline | share and changeset read-backs | 23, 36 |

## 3. At the end

1. For each path a user can take (page, API, agent tool), confirm the owner and
   role checks are on the path, not only on the screen.
2. Rule 41: what callers run is what you saved.
3. Put in your report, in plain words, anything that still does not follow, as
   `Security:` lines. Say nothing more when everything follows.

## Keep it cheap

- Do not re-read an entity you did not change.
- Read one component once and check all its rules from that read.
- Read a reference once per task.
- A sub-automation you wrote counts as its own automation; one you only call is
  read when it writes data or changes roles.
