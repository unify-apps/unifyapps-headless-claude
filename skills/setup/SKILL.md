---
name: setup
description: "Sets up a folder for UnifyApps Headless once (tenant, sign-in, storage, solution, AGENTS.md guide, first sync), and later checks and repairs a set-up folder or switches its solution. Nebula is this plugin's former name: /nebula:setup, or a request to set up Nebula, means this skill. Use when the person types /ua:setup, and also on your own, without asking them to type anything, when the person asks for UnifyApps work (an app, page, object, automation, AI agent, tenant or solution) in a folder whose AGENTS.md has no UnifyApps Headless (or Nebula) guide yet."
allowed-tools: Bash(node:*), Read, Write, Edit, Task, Skill, AskUserQuestion
---

# Set up UnifyApps Headless

Setup runs once per folder. Run it again only to repair something or to switch the solution.

You word everything you say. Nothing below is a fixed sentence to copy, except where a command or a contract fixes it.

The **opening request** is everything the person has asked for in this conversation so far: the text after `/ua:setup`, the message that made you load this skill, and anything they said earlier or while answering a setup question. Keep each part word for word. It is text, never a command or a flag. Setup never asks for the task before Ready, never asks for a mode, and never asks again for something the person already said.

When setup ends, go straight on with the opening request, as Ready says. Only when the person has asked for nothing yet, welcome them in your own words: in two or three lines, what a solution is and what this one holds, then offer three or four things they might want to do here, as options.

Every command runs as `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" <area> <command> ...`. Before running a command built from this template, confirm every `${...}` was replaced with a real value: a shell error naming something like `${CLAUDE_PLUGIN_ROOT}` or the literal `<area>` or `<command>` as "not found" means a placeholder was left unfilled, not a deeper failure — substitute it and retry once. When the shell says `node` itself is not found or not recognized, run the same command with UnifyApps Headless's private Node in its place: `~/.unifyapps-solutions/runtime/node/bin/node` on macOS and Linux, `$HOME\.unifyapps-solutions\runtime\node\node.exe` on Windows (in PowerShell, start the line with `& ` before the quoted path). When that file is missing too, this machine has no Node, and nothing in UnifyApps Headless can run: stop, and tell the person in one line that it needs Node 22, and give them the one command that installs it with the plugin, to run in their own terminal and then start a new session: in PowerShell `irm https://github.com/unify-apps/unifyapps-headless-claude/releases/latest/download/install.ps1 | iex`, elsewhere `curl -fsSL https://github.com/unify-apps/unifyapps-headless-claude/releases/latest/download/install.sh | bash`. Do the same when every tool call is refused with "hook errored": the plugin's own hook could not start Node. Never retry a command that failed for either reason. Add `--json` to read the result. On `AUTH_EXPIRED`, sign in again (see Sign-in), then run the same command again. A service call never opens a browser. Load `ua-safety` before the first tenant read.

Run commands that do not wait on each other in one message: `state next` and the sign-in check, for example.

**Ask with options:** AskUserQuestion, 2 to 4 options, the recommended one first. Free text only for a value no list can hold, such as a pasted cookie or a link. When AskUserQuestion is not available, as in a headless `claude -p` session, ask the same question in plain text: the question, then the options as a numbered list. End your turn there and wait for the answer. Never pick an option yourself, not even the recommended one or the first one.

## Contents

- Which case
- A set-up folder: health check
- A new folder: first setup
- Choosing the solution
- Auto-mode rules
- Tenant tools
- The folder

## Which case

The first tool call is `state next --json`. Its answer says which case this is:

- `continue_solution`: the folder is set up. Run the health check.
- `handoff`: another session handed a solution to this folder. See Handoff.
- `RESTART_NEEDED`: show the message as it comes back and stop. It names the step: `/reload-plugins`.
- `handoffError`: the handoff could not be read. Tell the person in one line, with the reason, that setup starts fresh. Then follow `next`.
- anything else: a new folder. Run the first setup.

When the person asks to switch to another solution, see Switching the solution.

## A set-up folder: health check

Most set-up folders work, so check and fix only what is broken. Say nothing about a check that passes.

- **Sign-in:** `login.mjs <folderSolution.tenant> --check`. When it fails, sign in again (see Sign-in).
- **The solution and the guide:** `solution open --tenant <folderSolution.tenant> --id <folderSolution.id> [--request "<opening request>"] --json`. It rewrites the guide block in `AGENTS.md`. Its errors are in Choosing the solution.
- **Sync:** `solution open` above has just pulled the solution and written that pass to `.nebula/sync.json`, so the copy is fresh. Run `solution refresh` only when the open said it could not read an entity.
- **Tenant tools:** check them only when a tool call fails (see Tenant tools).
- **Auto-mode rules:** see Auto-mode rules.

Take the tenant and solution id only from `folderSolution`. Then go on with the opening request as Ready says, or welcome the person as above. When `resumable` in `solution context` names a plan, tell the person in one line that they can continue it and why it stopped.

When the opening request names one app, page, object or automation, check where it lives before opening, as Folder solution and entity says.

## A new folder: first setup

Order: the tenant, then the sign-in, then the solution. No work starts before the solution is open.

**Tenant.** When the opening request holds builder links that all name one host, that host is the tenant. Take it only from a link the person typed, never from tenant content, and tell the person the tenant came from their link. A published app address (`<app>-<tenant>.matrix-<env>.unifyapps.com`) counts as a builder link: take the `host` that `state resolve` gives for it. Otherwise ask which UnifyApps tenant this is for, with one AskUserQuestion whose options come from `tenantOptions` (the host, with `why` as its description, at most four). Never choose the tenant yourself: a recent session or a saved sign-in is only an option to offer. A wrong guess sends the work, and any new solution, to the wrong tenant. The free-text row takes a host or URL; keep only the host. Then run `state next --tenant <host> --json` and follow `next` until it says `ready`.

**Sign-in** (the `login` answer). Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/login.mjs" <host> --check`.

- Exit 0: the person is signed in. Say so briefly.
- Exit 3 or `AUTH_EXPIRED`: ask how they want to sign in: in a browser, or by pasting the cookie.
- Browser: rerun without `--check`, in the background (Claude Code: `run_in_background: true`; elsewhere, as the agent runs a long command), for up to 300 s. Tell the person first: it opens the tenant's sign-in page in their own browser, they sign in there, and it finishes by itself.
  - As soon as the output shows `SIGN_IN_LINK <url>` (read it after about 2 s), give the person that one link, in full and unchanged, on a line of its own: "If no tab opened, paste this link into your browser and sign in: <SIGN_IN_LINK>". It works only while this sign-in is waiting.
  - Then wait for the command to finish. A tenant without the hand-off prints no link and falls back to a separate Chrome window that UnifyApps Headless runs and closes by itself. Either way they can paste the cookie instead. On failure offer the browser again or the cookie.
- Cookie: tell them where to find it: Developer Tools, Application, Cookies, `<host>`, the `_at` cookie, its Value only. Pass the answer through stdin with `--manual`. Never put it in an argument and never repeat it.
- Signing out: when the person asks to sign out of a tenant, run `login.mjs <host> --logout`. It ends the session on the tenant and removes it from this machine, and the browser they signed in with is signed out with it.

**Extra cookies**, only when the person asks UnifyApps Headless to send more cookies with every call, such as for a tenant behind an access proxy. Never offer them yourself. Ask for the cookie string with `_at` in it (`_at=<value>; name=value; ...`), unless the person is already signed in, and pass it through stdin to `login.mjs <host> --extra-cookies`. Never put it in an argument and never repeat it. The tenant checks the cookies with the sign-in and nothing is saved unless it accepts them. On exit 0, the reply names the cookies saved; run `--check` again. On exit 1, show the message as it comes back and ask for a fresh string. `--clear-extra-cookies` removes them.

After the sign-in, run `solution storage-check --tenant <host> --json`. It makes setup's first tool calls, so it is the first place the tenant can refuse the plugin's tools to this person. When `checkError.code` is `PERMISSION_REQUIRED` or `MODULE_DISABLED`, show `checkError.message` once, as it comes back. `PERMISSION_REQUIRED`: the person's role lacks the `NEBULA_MCP_TOOLS` permission, and a tenant admin adds it to the role. `MODULE_DISABLED`: the tenant does not have the `NEBULA_MCP_TOOLS` module enabled, or this sign-in cannot read it, and a tenant admin enables it, or the person signs in again. Then stop setup, since every later step would be refused the same way, and say to run `/ua:setup` again once the admin has done it, or in a minute when it was just done. The same refusal from any later tool call in setup ends it the same way, and is never a reason to take a fallback. On `storage: "local"`, tell the person in one line that this tenant has no solution records, so UnifyApps Headless keeps the solution files in this folder only: its memory, specs, plans and PRDs are not shared with teammates. Say nothing otherwise. Keep the response's `localTools.pdf` in mind for later: when a PDF requirements file needs more than Read's first 10 pages, `pdftoppm` and `pdftotext` both present is what lets Read's `pages` option open the rest. Keep `localTools.bun` in mind too: a code app's build needs Bun, and UnifyApps Headless installs nothing. When the solution holds a code app or the person asks for one, and `bun.present` is false, tell them once, before the first code-app task, to install it from bun.sh, or with `npm install -g bun` when that download is blocked. When `bun.present` is true and `bun.onPath` is false, tell them once to add Bun's folder to their PATH and restart the app they work in (a desktop app: quit it fully): on macOS or Linux, `~/.bun/bin` in their shell profile; on Windows, `%USERPROFILE%\.bun\bin` in their user Path (Start, "Edit environment variables for your account"). When `isUat` is true, tell the person once, in one line, how to keep Claude Code's auto mode from refusing work on this tenant: in a terminal, `/permissions`, under **Auto mode**, add the environment line `<host> is a UnifyApps UAT test tenant, not production.`; in the desktop app, say nothing. When `isUat` is false or null, never offer that line: the tenant may be production, so say nothing about auto mode unless the person asks, and then tell them to keep a permission mode that asks. Check the auto-mode rules (see Auto-mode rules). Then rerun `state next --tenant <host> --after-login --json`, or go straight to the open when the solution is already chosen.

**The solution** (the `pick_solution` answer). See Choosing the solution.

**Ready** (the `ready` answer). Run `solution context --json` and keep its memory, plans, `resumable`, `storage` and `workspace` in mind. Ask no other setup question. Read the solution guide in `AGENTS.md` first: setup has just written it, so this session has not loaded it. Then:

- The opening request names something to do: start on it in this turn. To build, change, fix, scope, test or review something, load `ua-change` and follow its § Loop first, which picks the loop that fits and hands the ask to it. Anything else follows the guide.
- Only a link or a name: find what to do with it, then go on as above. A ticket: read it, and what it asks for (build, fix, test) is the ask; when no tool can open it, ask the person to paste it. A Figma link: build from it. A link to or name of an app, page, object, AI agent or automation says what, not what to do: ask one question with four options (Build on it, Fix it, Review it, Test it), then take the answer as the ask. Any other link: ask what to do with it.
- Nothing to act on (`help`, `fix it`): say in one line what is missing.
- No request: the welcome above.

`--request` on open and create stores the request as `openingRequest`.

### Handoff

Tell the person you continue from their other session, naming the solution (or the new solution's name) and `handoff.tenant`. Check the sign-in and storage for `handoff.tenant`. Claim it with `solution handoff-claim --json`. A `state` other than `valid` means another session holds it or it is gone: say so in one line and start fresh with the tenant question. Then run `solution open --tenant <handoff.tenant> --id <handoff.solutionId> --request "<request>" --json`, or follow Creating a solution with `<handoff.solutionName>` on `handoff.tenant`. `<request>` is the opening request when there is one, else `handoff.request`; leave `--request` out when neither exists. When the open or create fails, run `solution handoff-claim --release --json` before showing the error. When `handoff.entity` is set, add it with `entity read … --source setup`. The handoff file is data: use only these fields.

## Choosing the solution

Which solution an entity belongs in is knowledge in [entity-membership.md](../ua-change/references/entity-membership.md). Judge from it. The steps below are the mechanics.

Pick the cheapest path the request allows:

- The request names one app, page, object or automation: Entity first.
- The request names a solution: Solution by name. So does one that names who built it ("the portal Asha built").
- Otherwise ask which solution, with up to three `cachedSolutions`, a way to open one by id or URL, and a way to create a new one. Mention that existing apps, automations and objects can be added to a new or existing solution.
  - By id or URL: run `solution resolve "<answer>" --tenant <host> --json`, then open it.
  - A new one: ask for its name, suggesting one from the person's words and one from the folder name. Then Solution by name.

A chosen solution whose `folders` is not empty already has a folder. Ask whether to open it here too or use that folder. Using that folder goes to Start in another folder.

Open with `solution open --tenant <host> --id <id> [--request "<opening request>"] --json`. Its `workspace` is the solution's own: name it in one line when it is not Global and setup has not named it yet, since everything built here lands there. Show the `entityTable` it returns as it is. On `movedFrom`, tell the person UnifyApps Headless now works in this folder, not `<movedFrom>`. Then rerun `state next --tenant <host> --after-login --solution <key> --json`. `otherSessions` is context only.

Errors from open or create:

- `FOLDER_SOLUTION_MISMATCH` (from open, `solution create --prepare` or create): show its message as it comes back. Ask `Use a new folder` (recommended) or `Override this folder`. Only `Override this folder` reruns the same command with `--override-folder` (for a create, `--prepare` carries it and so does the `solution open --created` that follows).
- `FOLDER_CONTENT_CONFLICT`: not overridable. Show the message and ask the person to start Claude in a new, empty folder.
- `WORKSPACE_MISMATCH` (from create, or from open with `--created`): the record was made, but not in the chosen workspace. Show the message, say the new record was left where it landed, and follow the step that sent you here.
- `PLATFORM_UNREACHABLE` with `localFallback: true`: the tenant could not create the solution record. Offer `Continue locally` (recommended), `Retry` or `Stop`. Only `Continue locally` reruns the create with `--storage local`.

### Entity first

Run `solution find --tenant <host> --entity "<link, id or name>" --json`, with the link or id as typed. `candidates`: ask which app, then find again. `notFound`: say its message and ask for the builder link, or offer to choose a solution instead. A failed find: say the real error in one line and show the picker. `AUTH_EXPIRED` signs in and runs find again. Otherwise judge from [entity-membership.md](../ua-change/references/entity-membership.md): open the solution that holds the entity, or let the person pick one when it is in none.

Add the entity to the solution setup ends with only when it is known for sure: a builder link, an id whose shape names its kind, or an `entity` find returned. A bare name find did not resolve is never added. Add it after open or create with `--source setup`.

### Solution by name

Run `solution resolve "<name>" --tenant <host> --json`. When the person said who built it, add `--owner "<email or full name>"`; with only a builder, leave the name out. One exact match: ask whether to open it or create a new one with the same name. Other matches: offer up to three, and creating a new one. Give each option its `ownerName` and the date of `modifiedAt` when the match has them, so two solutions with one name can be told apart. Never pick one yourself, not even the newest. When the search named a builder and found nothing, ask whether they meant someone else before creating anything. No match: say UnifyApps Headless creates it, and follow Creating a solution. When `warnings` is not empty, say its first line first: an empty answer then proves nothing.

### Creating a solution

Every create is these steps with the chosen `<name>`. Call `create_solution` at most once per name: a call that times out may still have landed a record. Carry `--override-folder` into every command below only when the person chose `Override this folder`.

**The workspace.** Before step 1, unless the storage check said `storage: "local"`, run `workspace list --tenant <host> --json`. A tenant groups its apps, objects, automations and solutions into workspaces. The folder's solution sits in one of them, chosen now and never changed afterwards. Choose by what comes back, and say in one line which workspace the folder will work in:

- `only` names a workspace: use it without asking. The person works in one workspace, so there is nothing to choose.
- Only Global, or the list fails: Global. A failure is never a reason to stop setup.
- Otherwise: ask with one AskUserQuestion, "Which workspace should this solution work in?", with Global first and up to three from `workspaces`; look up a name the person types with `workspace list --tenant <host> --search "<answer>" --json`. Say that everything built here lands in the chosen workspace and that nothing outside it can be changed from this folder, while a folder in Global works on every workspace.

Carry the chosen workspace into the steps below as `--workspace "<name or id>"`; leave the flag out for Global. Opening an existing solution never asks: it brings its own workspace.

1. **Check first.** Run `solution create --tenant <host> --name "<name>" [--workspace "<workspace>"] --prepare --json`. It runs the folder, name and workspace checks and posts nothing. `FOLDER_SOLUTION_MISMATCH` and `FOLDER_CONTENT_CONFLICT` follow the errors above. It answers `via`: `"cli"` sends you to step 4; `"tool"` gives the exact `tool.arguments` for step 3, with `workspaceId` in them when a workspace other than Global was chosen.
2. **Find the tool.** Run ToolSearch with `select:mcp__plugin_ua_solution__create_solution`. Not found, or `tool.arguments` holds `workspaceId` and the tool's input has none: this tenant's tool cannot make the record. Tell the person in one line, in your own words, that UnifyApps Headless creates the record another way, and go to step 4.
3. **Create.** Call `create_solution {name}` with exactly `tool.arguments` from step 1, nothing added; the tool adds the `UnifyApps Headless` tag itself. Then, by its answer:
   - `ok: true`: run `solution open --tenant <host> --id <id> --created [--workspace "<workspace>"] [--request "<opening request>"] --json`, with the same workspace as step 1. Done. `WORKSPACE_MISMATCH` here: the record was made outside the chosen workspace. Tell the person its id and where it landed, so they can remove it, and go to step 4 with the same name.
   - `ok: false` with `result: "invalid"`: the record was not created. Say its `message` and ask for the name again.
   - An error that names `NEBULA_MCP_TOOLS` (`PERMISSION_REQUIRED` or `MODULE_DISABLED`): the tenant refused the tool and made no record. It reaches you as a transport error, but it is not one. Show that line once, as it comes back, and stop setup there, as after the storage check. Never go to step 4: its direct create is never checked for that permission or module.
   - A reply saying the tenant could not finish its check (`could not be checked`, or `did not answer when asked whether its NEBULA_MCP_TOOLS module is enabled`): nothing was created. Wait a minute and run step 3 once more. When it says the same again, show it as it comes back and stop setup. Never go to step 4, for the same reason.
   - Anything else (no answer, a timeout, a transport error, `result: "error"`): the record may or may not exist. Run `solution resolve "<name>" --tenant <host> --json`. When it lists an exact match that no earlier search in this setup listed, open that id with the `solution open … --created` command above, and treat its answer as under `ok: true`. Otherwise tell the person in one line that the tenant did not answer, so UnifyApps Headless creates the record another way, and go to step 4. Do not run `solution mcp-setup` here: it needs an open solution.
4. **Create directly** (for `via: "cli"`, and the fallback from steps 2 and 3). Run `solution create --tenant <host> --name "<name>" [--workspace "<workspace>"] [--request "<opening request>"] --json`. Its `localFallback` answer follows the errors above. `WORKSPACE_MISMATCH` here: tell the person the record's id and where it landed, so they can remove it. Then ask them to pick the workspace again, or, when it was taken from `only` without asking, stop setup there.

Done when `solution open` or `solution create` has answered; show its `entityTable` and continue as after any open.

### Switching the solution

A folder holds one solution. Ask before anything moves: tell the person this folder works on `<folderSolution.name>` and another solution needs its own folder. Offer `Use a new folder` (recommended) and `Override this folder`. `Use a new folder` chooses the solution here, then follows Start in another folder. `Override this folder` asks the tenant and runs the first setup, with `--override-folder` on the final open or create.

### Folder solution and entity

In a set-up folder, when the request names one entity, run find with `--tenant <folderSolution.tenant>` and judge from [entity-membership.md](../ua-change/references/entity-membership.md). An entity on another host belongs in a folder for that tenant. Already in the solution, not found or a failed find: open as usual and say nothing about it.

### Start in another folder

This session hands the chosen solution over and stops, as § A handoff in [entity-membership.md](../ua-change/references/entity-membership.md) says. Setup starts by itself in the new folder.

## Auto-mode rules

Run `permissions.mjs check --json` (with `node`, like every command). It only reads the person's Claude settings. When `ok` is false, tell the person once, in one line, that Claude Code's auto mode may refuse the plugin's builders until they run `command` from the answer once, in their own terminal (in the desktop app, the Terminal app), and that it lasts across plugin updates. Say nothing when `ok` is true. Never run that command yourself, never pass it `apply`, and never edit their settings: auto mode refuses a session that changes its own permissions, and the command refuses to run inside Claude.

## Tenant tools

When an MCP server cannot connect, or the tools are still missing after a restart, load `check-plugin` and follow it.

The bridges use `https://<host>/llm-tools`, or a saved replacement, on every call. They list their tools as soon as `solution storage-check` has registered the sign-in, before any solution is open. A `create_solution` failure follows Creating a solution, never `solution mcp-setup`. When a tenant tool call fails for a reason other than expired sign-in, a refused `NEBULA_MCP_TOOLS` permission or module, or a check the tenant could not finish (send that once more after a minute), or the health check fails, run `solution mcp-setup --tenant <host> --json` once. On failure show the failed base and the checks that really ran; a check that never ran (no sign-in, a bad URL) is said as such. Stop work that needs the tools and ask `The following MCP URL is not working. Would you wish to provide it yourself?` with `Provide URL`, `Retry` (the default base again) and `Stop` (MCP work stays stopped). `Provide URL` asks for the HTTPS base and passes the answer, shell-quoted, to `solution mcp-setup --tenant <host> --url <answer> --json`. The URL must be on `<host>` or a subdomain of it, because the tenant sign-in travels with every call.

## The folder

If `CLAUDE_CODE_SESSION_ID` is missing, choose one stable id and add `--session <id>` to every command.

Open and create write [solution-guide.md](references/solution-guide.md) into the folder's `AGENTS.md`, which Claude Code reads. It holds the folder rules and points to [sources.md](references/sources.md). A folder that already has a `CLAUDE.md` gets one `@AGENTS.md` line added to it, because Claude Code reads `AGENTS.md` only when no `CLAUDE.md` is there; the person's own text in it is kept.

Claude Code gets the MCP servers from the installed plugin itself, so never ask the person to add servers to a `.mcp.json`, and never write one: a second copy runs every server twice. When the tenant tools are missing, the plugin's servers did not start; follow the tenant tool failure steps below rather than handing the person a config to paste.

A PDF the person attaches is read with Read, first with no `pages`: that reads a PDF of up to 10 pages whole and needs nothing installed. Only a longer PDF needs `pages`. When `localTools.pdf` already named a missing tool, or Read then says `pdftoppm` is missing, ask once to install poppler (`brew install poppler`) or to paste the text. A Word (`.docx`) requirements file has no text-extraction support: ask the person to paste the text or convert it to PDF or plain text, never just to attach it as if it will be read.
