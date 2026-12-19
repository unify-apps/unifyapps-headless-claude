# Check and fix, per component

## Contents

- Object; Role or team; Page and data source
- Automation; API, client, access profile and policy
- Connector and connection; Environment variable
- AI agent; Code app; App and sign-in settings
- Answering "is this following best practices?"

Judge the configuration you are given. **Vulnerable:** someone could reach data
or actions they should not. **Misconfigured:** a setting departs from best
practice but nothing is directly exposed. **Following:** neither. Apply a fix to
what you are building; on something that already existed, ask first
(`ua-safety`). The six core rules in [SKILL.md](../SKILL.md) count too, and
SKILL.md § Best practices per component says which verdict fails a build.

## Object

Rules 20, 40; owner filter and external access in [access-control.md](access-control.md).

| Broken when | Verdict | Fix |
|---|---|---|
| permission filter off or external access on, not asked for | Vulnerable | `update_object_settings`, panel `access` |
| a platform system object is used by an app | Vulnerable | remove it from data sources and roles |
| `auditable` off; a secret or identity field not `"format": "secure"` | Misconfigured | `update_object_settings`, panel `logging`; field format |

Follows when `get_objects` shows the filter on, no external access, history on
and secure formats.

## Role or team

Rules 13-17, 31.

| Broken when | Verdict | Fix |
|---|---|---|
| all objects or all connectors | Vulnerable | `mode: 'specified'`, `connectorsEnablement: SPECIFIED` |
| the default role or an everyone team holds a grant | Vulnerable | move it to a named role and team |
| a role for app users manages users, teams, roles or passwords, or holds other powerful rights | Vulnerable | remove the grant with the role permission tools |
| a team with object grants shares all records | Vulnerable | named team with listed members; an admin turns sharing off |
| app users can view users, teams or roles | Misconfigured | remove it; return names from an automation |

Follows when `get_role_details` and `get_team_details` show only named, needed
grants.

## Page and data source

Rules 18, 19, 32.

| Broken when | Verdict | Fix |
|---|---|---|
| a data source writes an object directly | Vulnerable | call an automation that checks the owner |
| rows scoped only by values set in the browser | Vulnerable | platform filter or a session value |
| a public page shows user data | Vulnerable | make the page private |
| a page that is not public maps to no group | Vulnerable | `apply_permission_edits` |
| no field list, raw errors, private values in the URL | Misconfigured | name fields; one fixed message |

Follows when writes go to automations, each read has a server-side scope and a
field list, and each private page names its group.

## Automation

Rules 2-10, 33-35, 41. Start from how it is triggered:

| Trigger | Look first at |
|---|---|
| called by a page or AI agent tool | caller check (2, 6, 7), chosen ids (5) |
| exposed through an API | sign-in on the group (1) and a check inside (2) |
| webhook or outside event | treat as anyone; re-read from the sender (2, 5) |
| reachable from a public page | no write, no user data (3) |
| schedule or background worker | its own identity and who asked (4) |
| record change or app event | which user it runs as, before using `USER.id` |

| Broken when | Verdict | Fix |
|---|---|---|
| no caller check ahead of user data, on any branch | Vulnerable | check `USER.id` or a platform role, then refuse |
| access decided by a sent role, user id, email or name | Vulnerable | `USER.id` and a role lookup |
| a role given without checking the caller's own | Vulnerable | check first; allow-listed role |
| caller picks host, object, automation or agent | Vulnerable | literal ids; exact host list |
| public call writes, or a job trusts a row anyone can write | Vulnerable | single-use code; take the row once and re-check |
| file link with no owner check or expiry | Vulnerable | owner check, expiry at most 24 hours |
| per-user cache with a fixed or blank key | Vulnerable | key with `USER.id` and record id |
| logging on where secrets or sensitive data pass | Misconfigured | `update_workflow_settings`, three switches off |
| export open to every viewer | Misconfigured | role check before export |
| upload type or size checked only in the browser | Misconfigured | check in the automation |
| saved differs from deployed; test job deployed | Misconfigured | deploy, or remove after a yes |

Follows when `open_workflow` shows the refusing branch before the first data
node, literal targets, and the logging switches off where needed.

## API, client, access profile and policy

Rules 1, 27-29.

| Broken when | Verdict | Fix |
|---|---|---|
| callable with `NO_OP` or a default webhook API, not meant public | Vulnerable | keyed access profile on the group |
| profile opens every API of a group; shared or weak key | Misconfigured | `allowedApis` per group; one client per caller |
| no rate limit or request validator | Misconfigured | `attach_policies` |
| CORS missing or catch-all for browser callers | Misconfigured | `CORS` with named `origins` |

Follows when `get_access_profile` shows a keyed method and named APIs, and
`get_api` shows the policies a call runs.

## Connector and connection

Rules 21, 22.

| Broken when | Verdict | Fix |
|---|---|---|
| certificate verification off | Vulnerable | `verifySsl` / `sslVerify` true |
| a secret field without `format: password`; a literal secret | Vulnerable | set the format; use a connection or `ENV.NAME` |

Follows when the read-back shows verification on and no literal secret.

## Environment variable

Rule 22. File links (rule 9) are in the Automation table above.

| Broken when | Verdict | Fix |
|---|---|---|
| a secret-named variable not `sensitive` | Vulnerable | `save_env_variables`, that variable with `sensitive: true` in `variables` |

Follows when `list_env_variables` shows `sensitive`.

## AI agent

Rules 23, 24; tools follow the automation section.

| Broken when | Verdict | Fix |
|---|---|---|
| graph, knowledge or agent open to an everyone group | Vulnerable | grant named people or groups |
| web search, code, file link, raw HTTP or platform-write tool not needed | Vulnerable | remove with the tool and capability settings |
| model not on the allowed list | Vulnerable | pick one with `list_models` |
| user or document text put into a prompt without delimiters | Vulnerable | wrap it and name it data |
| guardrails off | Misconfigured | a `Security:` line for an admin to turn them on |

Follows when `get_agent` and `read_guardrails` show only needed tools, named
access and guardrails on.

## Code app

Rules 25, 26, 37, 38.

| Broken when | Verdict | Fix |
|---|---|---|
| secret in source or bundle | Vulnerable | automation with `ENV.NAME` or a connection; rotate |
| access or protected values decided in the browser | Vulnerable | move the check to an automation |
| remote script, or data sent to an unnamed host | Vulnerable | remove it |
| public, and the person did not ask for it | Vulnerable | `PRIVATE` (core rule 1) |
| unknown packages, personal data on the device | Misconfigured | fix package list, clear storage use |
| content security policy off or wildcard | Misconfigured | panel `csp` of `update_code_app_settings` |

Follows when the committed files and `get_code_app_settings` show none of these.

## App and sign-in settings

Rules 11, 12, 30, 38, 39.

| Broken when | Verdict | Fix |
|---|---|---|
| token accepted without all checks; account flow trusts the request | Vulnerable | enforce `exp`, `aud` and `iss`; fixed role and tenant |
| a sign-in provider nobody asked for, or a required one inactive | Misconfigured | `set_app_sign_in_provider` |
| content security policy off, or wildcard origins | Misconfigured | `update_app_settings` |
| expression options unticked | Misconfigured | a `Security:` line for an admin (no tool sets them) |

Follows when `get_app_sign_in_providers` and `get_app_settings` show what was
asked.

## Answering "is this following best practices?"

One answer per component, in plain words, with three parts:

- **Verdict:** Following, Misconfigured or Vulnerable. The worst one wins.
- **Why:** one line naming only what does not follow.
- **Fix:** one line, or "none needed".

Where only an admin or the owner can set it, the fix line is the `Security:`
line of [SKILL.md](../SKILL.md). What you could not read is **Not checked**,
with the reason, never Following.
