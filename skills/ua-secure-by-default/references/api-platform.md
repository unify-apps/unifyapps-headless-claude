# API Platform rules

## Contents

- Vulnerable when broken: rule 1
- Misconfigured when broken: rules 27, 28, 29

Each rule: the heading is the best practice; a Never line shows how it is
broken; Do is the fix; Prove is the read-back.

Applies to every API group, API, client, access profile and policy. Tools are on
the `api-gateway` server; `api-groups`, `api-access` and `api-policies` say how
each call works. The rule that No Auth needs the person's own words is in
[access-control.md](access-control.md) § API access.

## Vulnerable when broken

### 1. Every API needs sign-in

- When: `save_api_group`, `save_api`, `save_access_profile`, or a webhook deploy.
- Do: give each group its own keyed access profile.
- Never: an active `NO_OP` profile the person did not ask for (above). Never
  add user data to a group that has one: the keyed profiles then lock nothing.
- Never: leave a group with no profile of a method and assume it is closed. A
  global access profile of that method can still reach it.
- Never: publish data work through a Webhook automation's default API; deploying
  one adds an API any caller can use. Use a Callable automation behind your own
  group. When a webhook is required, apply rule 2 and say the URL stays open.
- Prove: `get_api_group` lists the profiles; `get_access_profile` shows method
  and `active`; `list_apis` with `automationId` shows every API of an automation.
- Report: `Security: <group> can be called without sign-in — needs the person to confirm it is meant to be public`

## Misconfigured when broken

### 27. Each caller gets its own key and only the endpoints it needs

- When: a client or access profile is created or changed.
- Do: one `save_client` per outside caller. Pick `OAUTH2`, `JWT_TOKEN` or
  `AUTH_TOKEN`. Send `groupIds` with only the groups needed, and an
  `allowedApis` entry for every one: a group with no entry opens all its APIs,
  later ones included. Set `methods` on `save_api` to those in use.
- Never: `BASIC_AUTH` unless the caller can send nothing else; then a generated
  password of at least 16 characters mixing at least three kinds. Never
  `CUSTOM_TOKEN` or `CUSTOM_WORKFLOW` unless named (a `CUSTOM_WORKFLOW` key
  cannot be rotated). Never share a password, token or signing secret between
  clients or profiles. Never put a key for outside callers on an External API
  backing whose service must not receive it: it forwards the caller's headers.
- Good: `groupIds: [orders]`, `allowedApis` naming two APIs.
- Prove: `get_access_profile` shows `groupIds`, `allowedApis`; `get_api` shows
  `methods`. Keys are shown once, to a file: follow `api-access`.
- Report: `Security: <profile> reaches every API — needs an admin to limit or remove it`

### 28. Every API group carries a rate limit and request validation

- When: any group that has an API, with or without a mention of policies.
- Do: attach `RATE_LIMITING` (or `USAGE_QUOTA`) with `attach_policies`. On the
  access profile it counts per caller; on the group or API all callers share it.
  Use the requirement's number; with none, set 60 per minute and say so.
- Do: attach `REQUEST_VALIDATOR`: `protocols` `https`, `allowed_content_types`
  `application/json`, a `body_schema`, a `parameter_schema`. The body schema is
  checked on JSON calls only.
- Do: when the caller is one fixed server or partner, also attach
  `JWT_VALIDATION` or `IP_BASED_ACCESS_CONTROL`.
- Never: change a shared policy without reading everywhere it is attached.
- Prove: `get_policy` shows config and attachments; `get_api` with `profileId`
  shows what a caller's call runs. Prove blocking only as `api-policies` allows.
- Report: `Security: <policy> is not set — needs an admin to provide it or limit calls at the gateway`

### 29. CORS is never treated as sign-in

- When: browsers call the API.
- Do: attach `CORS` with `origins` naming only the client's origins; keep
  `https` in `protocols`. With no CORS policy every origin is allowed.
- Never: a catch-all origin. Never `CORS` on a group reachable with `NO_OP` as
  its only protection: servers and scripts ignore it.
- Prove: `get_policy` shows `origins`; `get_access_profile` shows a method other
  than `NO_OP`.
