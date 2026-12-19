# Roles, teams, pages and data

## Contents

- Vulnerable when broken: rules 13, 14, 15, 16, 17, 18, 19, 20
- Misconfigured when broken: rules 31, 32, 40

Each rule: the heading is the best practice; a Never line shows how it is
broken; Do is the fix; Prove is the read-back.

`governance-roles`, `governance-people` and `governance-assignment` say how each
write works. Read with `get_role_details` before every grant: a grant replaces
the list it names.

**Everyone team:** named All Users or All Application Users, or a team whose
criteria match every user of the app. **App user role:** any role that is not
for administrators only.

## Vulnerable when broken

### 13. No grant on all objects or all connectors

- Do: `apply_role_entity_type_permission_edits` with `mode: 'specified'`, only
  the objects and permissions the task needs;
  `apply_role_connector_permission_edits` with `connectorsEnablement: SPECIFIED`.
- Never: `mode: 'all'`, `ALL` or `EXCEPT_SPECIFIED`.
- Prove: `get_role_details` shows both modes.

### 14. No grant to the default role or to an everyone team

- Do: make a named role and a named team for the access.
- Never: add any object, connector, app or record-type grant to the Default Role,
  or to a role an everyone team or everyone mapping holds. Above all never view,
  read, export, decrypt or view-PII on an object with per-user records.
- Never: give All Users or All Application Users a role named Admin,
  Administrator or Owner.
- Prove: `get_team_details` of the everyone teams and `get_role_details` of the
  default role show no new grant. Tell the person about any already there.

### 15. Only administrator roles manage users, teams, roles or passwords

- When: `apply_role_platform_permission_edits`, or a role copied from another.
- These count: create, edit, update, delete or all on users, teams (user
  groups), roles, role mappings or permission groups, and reset password on any
  record type.
- Do: put them only on a role meant for named administrators, after the
  person's yes (`confirm: true`).
- Never: give one to an app user role, to a role an automation or persona switch
  hands out, or to a team of ordinary users. Its holders can make themselves
  admin.
- Prove: `get_role_details` of every role you touched names none of them.

### 16. No broad role gets other powerful rights

- Never, for a wide audience: create, edit or delete on apps
  (`e_interface`) or automations (`WORKFLOW_DEFINITION`); any `Standard`
  permission; raw query; view PII; decrypt; view run history; impersonation
  *(unverified: read exact names with `get_platform_permission_options` and
  `get_entity_type_permission_options`)*.
- Never: edit, deploy and run history together on one non-owner person or team.
- Never: hand-written user ids in code as admins (a list like `ADMIN_USER_IDS`
  or a bypass list). Check a role or team.
- Never: give one team grants on another team's records unless the requirement
  names it. Tell the person each team that holds a grant on a per-user object.
- Never: turn on impersonation or delegation for an app unless asked.
- Prove: `get_role_details`; no literal user id in `open_workflow`.
- Report: `Security: sharing of <automation> is not set — needs its owner to make sure no everyone group can edit, deploy, delete, run raw queries or view runs`

### 17. No team that holds object grants shares all records

- When: a role is mapped to a team.
- Do: read the team with `get_team_details`. The built-in everyone teams share
  all records by default *(unverified)*, so a grant there shows every user
  everyone's records. When a few people must see all records, use a named team
  with listed members.
- Never: map a role with object grants to an everyone team, or to any team that
  shares all records unless its whole membership must read every record.
- Report: `Security: all-records sharing is not off for <team> — needs an admin to turn it off or move the grants`

### 18. A page writes nothing itself, and reads only the signed-in user's rows

- When: any data source.
- Do: send every create, update and delete to a callable automation that checks
  the owner and names the fields. For reads of per-user records rely on the
  platform's permission filter, or filter on a session value in an automation.
- Never: a direct object create, update or delete data source. Never scope rows
  by a value set in the browser ([access-control.md](access-control.md) § The
  owner check in an automation, "A page filter is not a check"). Never read
  unfiltered an object holding per-user rows that has no owner field: add the
  owner field. Never call a platform, REST or
  connector operation from a page with an id the user can change.
- Prove: `get_data_sources` shows writes going to automations, and each read's
  filter source and field list.

### 19. Every page that is not public maps to a permission group

- When: a page is created.
- Do: map it with `apply_permission_edits`; groups come from
  `get_permission_group_options`. Admin, manage, settings and governance pages
  get an administrators-only group.
- Never: leave a page open or unmapped: every signed-in user reaches it. Hiding
  a menu item is not a restriction. When no fitting group exists, follow
  [access-control.md](access-control.md) § Roles and permission groups. After mapping, open the page
  as an app user in the group: a mapping must not replace the server check
  *(unverified: roles held only in the app scope may not count for pages)*.
- Prove: the permission read-back names every page and its group.
- Report: `Security: permission group <name> is not set — needs an admin to create it and map <page>`

### 20. Platform system objects stay out of apps

- Never: read, write or grant `MASKING_KEYS`, `e_data_catalog`, `e_filter_view`
  or `STANDARD_AI_AGENT` through an app's pages, automations or app user roles.
- Prove: `get_data_sources`, `open_workflow` and `get_role_details` name none.

## Misconfigured when broken

### 31. App users cannot list users, teams or roles

- Never: give an app user role view or read on users, teams or role definitions.
- Do: when a picker needs names, return them from an automation with a fixed
  field list and filter.
- Prove: `get_role_details`.

### 32. Named fields, plain errors, nothing private in a URL

- Do: the field list and the plain error of [access-control.md](access-control.md)
  § Reads and [secrets-and-config.md](secrets-and-config.md) § Runs and error
  handling, on every data source and fetch node.
- Never: return a whole record (above all one with password, secret, token,
  one-time code, identity number, card, bank, birth date or salary fields),
  another system's raw answer, an error object or a token. Never rely on a
  `RESPONSE_TRANSFORMER` policy to strip fields: when it fails the answer goes
  out unchanged.
- Never: a token, password, code, email or phone in a URL, query string or page
  input (one exception: the single-use, expiring code of rule 3 in an invite or
  reset link, with no email or phone beside it). Pass a record id only where the server checks its owner.
- Prove: field lists and failure branches.


### 40. Objects keep a change history; sensitive fields are secure

- Do: on every object you create set `auditable` (`update_object_settings`,
  panel `logging`); a standard object refuses that call, so it is skipped.
  Give secret and identity-number fields `"format": "secure"` unless the build
  must filter by them; say which. Set retention where data has a natural end
  ([access-control.md](access-control.md) § Reads).
- Never: treat a secure field as access control. Grant read and decrypt on its
  object narrowly.
- Prove: `get_objects` shows settings and formats.
- Report: `Security: masking of <field> is not set — needs an admin to restrict who sees it`