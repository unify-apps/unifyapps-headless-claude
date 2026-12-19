# Automation rules

## Contents

- Vulnerable when broken: rules 2, 3, 4, 5, 6, 7, 8, 9, 10
- Misconfigured when broken: rules 33, 34, 35, 41

Each rule: the heading is the best practice; a Never line shows how it is
broken; Do is the fix; Prove is the read-back.

Applies to every automation, sub-automations and AI agent tools included. The
owner check and named fields are in [access-control.md](access-control.md), SQL
parameters and outbound addresses in [secrets-and-config.md](secrets-and-config.md),
and re-reading a state before acting on it in [business-rules.md](business-rules.md).
Read back with `open_workflow`.

## Vulnerable when broken

### 2. An automation reachable from outside checks the caller itself

- When: it has an API, webhook or event entry, or a page, agent or API calls it.
- Do: before the first read or write of stored data that not every signed-in
  user may see, on every branch and mode (preview and export too), branch on who is running
  (`USER.id`, or a role or team the platform holds) and `stop()` or respond with
  a refusal. A key names a client, not the person behind it.
- Never: count "only our page calls it", a hidden button or an API key alone as
  the check. Never accept a caller value `EQUAL` to a stored value as the only
  gate, except the single-use code of rule 3.
- Prove: the refusing branch, ahead of the first data node.

### 3. What a public page can call writes nothing and reads no user data

- When: an app or page is public, or a sign-up, invite or landing page calls an
  automation.
- Do: keep public pages to sign-in, sign-up, reset and landing pages, and use
  the platform's own sign-up and password pages. When the requirement
  needs a public call, have it prove something only the right person holds: a
  single-use, expiring code, stored as a hash and checked before anything else.
  Return the same answer for every failure.
- Never: a write, or a read of records a user owns, reachable with no sign-in and
  no such proof ([access-control.md](access-control.md) § Automations with no
  signed-in user).
- Report: `Security: <automation> answers signed-out callers — needs the person to confirm that and try it signed out`

### 4. A background job acts for a named, least-privileged identity and proves who asked

- When: a scheduled automation, a worker started by another one, a job row.
- Do: where a tool can set who a job runs as, give the job its own identity,
  with only the objects and connectors it needs (rule 13 with `mode:
  'specified'`, connectors `SPECIFIED`); otherwise the Report line below. When a person
  starts it, the starting automation checks them (rule 2) and stores `USER.id`
  on the job row; the worker takes the row once and checks that person's right
  again before acting.
- Never: an administrator's identity or a personal connection for a job. Never
  let a worker be run directly by app users. Never trust a user id or flag on a
  row those users can write.
- Prove: `open_workflow` shows both checks and the row taken once; `get_role_details`
  shows the job's grants.
- Report: `Security: <automation> has no identity of its own — needs an admin to give it a
  least-privileged one` *(unverified: no tool is known to set who a job runs as)*

### 5. A caller never chooses the host, object, automation or agent

- When: a node calls another automation or agent, uses an object type, or calls
  a URL (`custom_http_endpoint_execute`, connector actions, file download steps
  such as `utility_by_unifyapps_download_file_as_string`).
- Do: write `object_type`, the automation id, agent id and `https` base address
  into the node. A caller's sheet, document, folder or file id read through a
  shared connection is checked against what that caller may use, or refused.
  When the caller must pick a host, match the whole host against
  a fixed list and refuse the rest, and set the step not to follow redirects.
- Never: take a URL, host or id of these from a trigger input, or from an
  earlier step's output that started as input. The host check itself is in
  [secrets-and-config.md](secrets-and-config.md) § Queries and outbound calls.
- Prove: literal ids; the host check ahead of the call.

### 6. A role or user sent by the caller never decides anything

- When: a condition or lookup concerns a role, admin status or permission.
- Do: take the person from `USER.id` and look the role up from the platform or a
  stored record in the same run (`standard_entities_check_entity_permissions`,
  `standard_entities_check_user_in_user_group`, or `USER.staticUserGroups` and
  `USER.dynamicUserGroups`).
- Never: branch on an input such as `role`, `isAdmin` or `permission`. Never run
  a role lookup for a user id the caller sent and then trust the result, unless
  an earlier step matched it to `USER.id`. A role the caller *asks for* is a
  value to validate, never proof of what they hold.
- Never: rely on the session's role list alone for an app's own roles. A
  published app may sign people in as app users whose session differs from the
  builder preview *(unverified)*; test as an app user.
- Prove: the lookup's user is `USER.id`; no condition reads a role input.

### 7. Identity is the platform user id

The owner check itself is in [access-control.md](access-control.md) § The owner
check in an automation. On top of it:

- Do: key app access rows by an owner field of your own, set from `USER.id`.
  Never compare `USER.id` with the record's system owner field (`oUId`,
  `ownerUserId`) *(unverified: whether the two ever match)*. A
  guest's id is `USER.userId`, not `USER.id`.
- Never: decide access or ownership from an email or a name the caller sent.
  Where a record can only hold an email, compare it with
  `USER.contactDetails.email`, which the platform sets, never with an input.
- Prove: the owner field and the condition use `USER.id`, or the platform's
  own email.

### 8. An automation that gives roles checks the caller's own role first

- When: a step assigns or removes a role or adds a user to a team
  (`standard_entities_assign_roles` and similar), including a
  "switch persona" action or an invite.
- Do: first check the caller's own role as in rule 6. Take the role from a fixed
  list allowed for that caller, and the target user from a stored record.
  Assigning replaces the whole set ([access-control.md](access-control.md) §
  Roles and permission groups): read it, change only your app's roles, write,
  read back.
- Never: assign a role or user taken from the request. Never let such a data
  source run with more rights than the person clicking (a "run as admin"
  option). Never hand out a role that manages users or roles (rule 15).
- Prove: the role check ahead of the step; a literal or allow-listed role.

### 9. A file link is made only for the file's owner, and expires

- When: `utility_by_unifyapps_generate_public_url`, a public upload, or an
  agent's public file link tool.
- Do: find the file through a record the running user owns, then make the link
  with an expiry, the shortest that works and never above 24 hours *(unverified:
  read the inputs with `get_operation_schema`)*. Return it to that person only.
- Never: make a link from a file reference the caller sent. Never send it to a
  channel, broadcast or other recipient. Never `upload_public_file` or `PUBLIC`
  visibility for personal files. Keep an agent's public link tool off.
- Prove: owner check, expiry input and where the link goes.

### 10. A cached per-user result is keyed by the user and the record

- When: a node has `cacheConfig` and reads stored records, uses the user's
  session, or takes a user, email, customer, account, phone or token input.
- Do: build `cacheKey` from pills that include `USER.id`, the tenant or company
  scope, the record id, filters and page.
- Never: a fixed or blank key on such a node. A result identical for every
  caller may be cached without them.
- Good: `{{ n_CTX.outputs.userId }}_{{ n_CTX.outputs.recordId }}`
- Prove: the node's `cacheKey`.

## Misconfigured when broken

### 33. Logging is off where credentials or personal secrets pass

- When: a step or input holds a password, one-time code, token, key, or writes
  salary, card, identity-number or birth-date fields.
- Do: with `update_workflow_settings` set `enableRunLogging`,
  `enableNodeLevelLogging`, `enableVariableLogging` to false. Treat variable
  logging as on until you set it. Debug with test runs on made-up data.
- Never: keep such a value in a variable or return it.
- Prove: the three switches *(unverified: whether this covers every stored copy)*.
- Report: `Security: run logging is not off for <automation> — needs its owner to turn it off`

### 34. Sensitive business data stays out of run logs and goes only to allowed people

- When: an automation reads, writes or exports customer, financial, HR or
  security records.
- Do: the logging switches of rule 33. Before an export, check that the
  running user's role may export, and apply the owner filter.
- Never: write such rows to logs or code output. Never let everyone who can view
  the data export it, or send an export anywhere but to the person who asked.
- Prove: the switches, the role check ahead of the export, where the file goes.
- Report: `Security: <automation> exports <data> to anyone who can view it — needs the person to name who may export`

### 35. An upload is checked again by the automation that receives it

The block's own limits are in [rendering-and-uploads.md](rendering-and-uploads.md)
§ Files a user uploads. They run in the browser, so:

- When: a File Upload block or a file upload node.
- Do: before using or storing the file, branch on its real type
  (`files_by_unifyapps_get_file_mime_type`) against an allowed list, and on its
  size; refuse the rest.
- Never: count `supportedFileTypes` or `maxFileSize` on the block: they run in
  the browser.
- Prove: both checks ahead of the first use. Then ask about scanning
  ([ask-the-person.md](ask-the-person.md)).


### 41. No test automation stays deployed, and saved matches deployed

- When: you finish a task.
- Do: deploy what callers use when the task includes a deploy; callers run the
  deployed version, so an undeployed fix protects nobody. Check the automations
  you changed and those your pages call.
- Never: deploy a test, seed or debug automation on a shared or production
  tenant. Removing one needs a yes.
- Prove: `open_workflow` shows saved and deployed versions.
- Report: `Security: <automation> runs an older version — needs the person to approve a deploy`