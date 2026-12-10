# Security

## Report a problem

Report it privately on GitHub: open this repository's **Security** tab and choose **Report a vulnerability**. Only the maintainers see the report. Please do not open a public issue or pull request for a security problem.

Tell us:

- what an attacker can do, and what they need first,
- the steps to reproduce it,
- the UnifyApps Headless version (`version` in `package.json`) and the coding agent you used.

Never include a cookie, token, password or customer data in the report.

## Scope

The UnifyApps Headless plugin code in this repository: `scripts/`, `hooks/`, `agents/`, `skills/`, `setup.sh` and the plugin and MCP config. Problems in the UnifyApps platform or in Claude Code itself go to their own owners; tell us if you are not sure.

## Where the builder guard runs

Builder agents read tenant content, and an instruction planted there could try to steer one. In Claude Code, a `PreToolUse` hook (`scripts/tool-guard.mjs`) limits every builder, even with permission prompts off:

- it writes only inside the working folder or the system temp folder, never to files that run code or steer Claude later,
- it cannot read or search the person's saved sign-in, SSH or cloud keys, or a test user's sign-in,
- its shell is refused those same secrets, scheduled jobs, `sudo`, and scripts that call the tenant directly,
- it cannot forge the person's yes to a call that cannot be undone.

## What the guard is, and what it is not

- **A second check, not a boundary.** The guard reads the text of each command and the path of each file. A script, or a command written another way, can reach what a blocked command names. It is there to stop a builder that tenant content has steered, not to contain a program.
- **Its file and command limits are for builders only.** Your main session is your own: it reads and writes what you point it to. Every session is still kept away from the files that record your yes. When the guard cannot start or does not answer within 30 seconds, the call is refused, in your main session too (Claude Code 2.1.295 or later). When it starts but cannot read a call, it refuses the call for a builder only.
- **A file on your own computer.** Anyone who uses the computer can change it. A builder cannot, because it may write only in the working folder and the temp folder.
- **The limits that always hold are on your tenant.** The plugin acts as you, so the tenant lets it do only what your account may do. A tenant admin can limit it further with your role's rights to UnifyApps Headless tools (view, create, edit and delete), or turn the tools off. Deletes and public uploads also wait for your yes in the MCP bridge.

For a hard limit on files and the network, run the builders in Claude Code's sandbox.

## Run builders in Claude Code's sandbox

Run `/sandbox` in a Claude Code session, or add this to `~/.claude/settings.json`, with your tenant's host:

```json
{
  "sandbox": {
    "enabled": true,
    "network": { "allowedDomains": ["your-tenant.unifyapps.com"] }
  }
}
```

- It limits the shell commands every session runs, builders included: writes stay in the working folder and the temp folder, credential folders such as `~/.ssh` and `~/.aws` are hidden, and the network reaches only the hosts you allow. A command that reaches a new host asks you first.
- It does not cover the MCP servers, the hooks, or the Read, Write and Edit tools. The plugin's tenant tools run in its MCP servers, so they keep working, and the guard still limits the builders' file tools.
- It runs on macOS, Linux and WSL2. Linux and WSL2 need `bubblewrap` and `socat`. It does not run on Windows itself.

## Please do not

- test against a production tenant, or against data that is not yours,
- read, change or delete other people's data,
- share the problem publicly before it is fixed.

## What happens next

We reply within 3 working days, and tell you when a fix ships.
