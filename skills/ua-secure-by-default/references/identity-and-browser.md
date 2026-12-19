# Identity and browser rules

## Contents

- Vulnerable when broken: rules 11, 12
- Misconfigured when broken: rules 30, 38, 39

Each rule: the heading is the best practice; a Never line shows how it is
broken; Do is the fix; Prove is the read-back.

## Vulnerable when broken

### 11. A token is accepted only after signature, expiry, audience and issuer pass

- When: a caller sends a token, or a step signs or checks one.
- Do: let the platform verify: a `JWT_TOKEN` access profile with
  `reservedClaimsToEnforce` `exp`, `aud`, `iss` and `acceptedIssuers`; or a
  `JWT_VALIDATION` policy with its key, `reservedClaims` including `iss` and
  `aud`, `expectedIss` and `expectedAud`. The policy checks expiry itself.
- Do: in an automation, stop on every failed or errored check, check `exp`,
  `aud` and `iss`, and scope later reads by the verified claim, not by an input.
- Never: treat `utility_by_unifyapps_decode_jwt_token` as a signature check
  *(unverified)*. Never set `onError: 'CONTINUE'` on the check. Never use one
  signing secret in more than one automation or purpose: put signing and checking
  each in one automation, secret in a sensitive environment variable.
- Prove: `get_policy` or `get_access_profile` shows `exp`, `aud` and `iss` enforced; `open_workflow`
  shows the refusing branch and the claim used.

### 12. Sign-in, sign-up, reset and admin requests are checked on the server

- When: any login, registration, password, invite, payment or admin flow.
- Do: use the platform's sign-in, sign-up and password pages (every app has
  them; `create_auth_pages` makes app versions). A sign-up or invite automation
  sets role and tenant from fixed values or stored records.
- Do: bind a reset to the account that proved itself in that reset. Check the
  running user's role in every admin automation before its first write
  (rules 6, 8).
- Never: build a login of your own unless the requirement names it. Never read
  identity, role or tenant from the request. Never call `reset_user_password`
  from data a caller sent, or without the person's yes.
- Prove: `open_workflow` shows fixed role and tenant, and the check.

## Misconfigured when broken

### 30. Sessions and sign-in come from the platform and its providers

- When: an app's sign-in is set up or checked.
- Do: switch on only the provider the requirement names, with
  `set_app_sign_in_provider`. When single sign-on is required, switch the
  password provider off for that app, after the person confirms someone can
  still sign in. Read with `get_app_sign_in_providers`: an SSO provider that is
  listed but not `active` protects nothing.
- Never: make, store or extend session tokens in an app, record or code app.
- Prove: `get_app_sign_in_providers` shows each provider and `active`.
- Report: no tool sets a provider's own settings (session length, automatic
  account creation, a second sign-in step); ask and report as in
  [ask-the-person.md](ask-the-person.md).


### 38. Apps enforce a content security policy with named origins

- When: an app or code app is created or its origins change.
- Do: set `enforceCSP` (panel `csp` of `update_code_app_settings`, or
  `update_app_settings` for a no-code app *(unverified)*). Name each origin in
  `resourceControl`. Limit `frameAncestors` to origins that must embed the app;
  empty when none does. Lists are replaced whole: read, then send all.
- Never: `*`, a bare scheme such as `https:`, or in production a frame origin
  containing `uat`, `qa`, `dev`, `preview`, `localhost` or `*`. Never turn on
  camera, microphone or location the app does not use *(unverified)*.
- On an existing app, ask before enforcing: a missing origin blocks what the
  app loads. Try origins with `checkUrls`.
- Prove: `get_code_app_settings` or `get_app_settings` shows the three values.

### 39. The builder's three expression options are ticked

- When: a new no-code app, or an existing one you are asked about.
- These sit under the builder's developer options and no tool is known to set
  them: "Don't recursively keep evaluating an expression", "Don't re-evaluate an
  expression result on the server", "Let expressions use the browser directly".
- Do: read `get_app_settings` for stored flags
  (`shouldSkipRecursiveEvaluation`, `shouldSkipReEvaluationOnServer`,
  `allowBrowserAccessInExpressions`) *(unverified)*; ask as in
  [ask-the-person.md](ask-the-person.md).
- Report: `Security: the expression options are not set for <app> — needs an admin to tick them under developer options`