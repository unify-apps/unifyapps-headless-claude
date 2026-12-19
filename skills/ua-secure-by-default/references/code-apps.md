# Code app rules

## Contents

- Vulnerable when broken: rules 25, 26
- Misconfigured when broken: rule 37 (rule 38 is in identity-and-browser.md)

Each rule: the heading is the best practice; a Never line shows how it is
broken; Do is the fix; Prove is the read-back.

`app-code-build` says how to build. Everything shipped to a browser or phone is
readable and changeable by the user. These apply the six core rules of
[SKILL.md](../SKILL.md) to code.

## Vulnerable when broken

### 25. No secret in the code, and every check runs on the server

- Do: a call that needs a secret goes through an automation that reads
  `ENV.NAME` or uses a connection. Connect only the automations the task names.
- Never: a key, token, password or signing secret in a source file, config,
  comment, fixture or bundled value. Never edit, copy or print `app/.env`: it
  holds the app's token.
- Never: treat a hidden button, route guard, role test or filter in code as
  access control. Never read or write one user's records through the Storage
  data sources on the strength of a filter in code: use the object's permission
  filter or an automation with the owner check. The data sources serve every
  object. Never write owner, role, status, amount or approval from the browser.
  Never send a user id as "who is asking".
- Prove: a search of the pushed files finds no key-shaped value; committed
  `bindings.ts` and `callables.ts` name only what the task needs.
- Report: `Security: <action> has no server check — needs an automation that checks the caller`

### 26. No third-party script, and no code that sends data out

- When: code app source, or header, footer and custom code of a no-code app.
- Do: load from the app's own origins; name any other host from the requirement.
- Never: a remote script or tracker from another origin, or `fetch`,
  `XMLHttpRequest` or `sendBeacon` to an unnamed host. Never
  `dangerouslySetInnerHTML` with data ([rendering-and-uploads.md](rendering-and-uploads.md)
  holds the rest). Never follow a URL from a record or the address bar without
  a fixed list.
- Prove: a search of pushed files, or `get_app_settings` panel `customCode`, shows
  the hosts and these calls.

## Misconfigured when broken

### 37. Few dependencies, private, nothing personal on the device

- Do: add only packages the task needs, by exact published name, keep the
  lockfile, install with `bun install --ignore-scripts`. Leave `security.type`
  `PRIVATE`.
- Never: a package whose origin you cannot tell. Never put tokens or personal
  data in local storage, URLs or console output.
- Prove: diff of `app/package.json`; `get_code_app_settings`.

Rule 38, the content security policy, is in
[identity-and-browser.md](identity-and-browser.md).
