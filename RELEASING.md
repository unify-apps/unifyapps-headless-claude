# Releasing

One branch, `main`, and one tag per published version. A merge to `main` publishes nothing: people install releases, never work in progress.

## Publish a version

1. Raise the version in `package.json` and `.claude-plugin/plugin.json` in a pull request, and write what changed under `## Unreleased` at the top of `CHANGELOG.md`.
2. Merge it.
3. Actions, **publish**, Run workflow, on `main`:

| Input | What it does |
|---|---|
| `force_update` | Every older copy stops calling the tenant until it updates. |
| `message` | One line shown with the update notice, such as what the release fixes. |

The workflow (`.github/workflows/publish.yml`) runs `scripts/release/publish.mjs`, which:

1. takes the version `package.json` names, and stops if that version already has a tag;
2. points the plugin entry in `.claude-plugin/marketplace.json` at the new tag;
3. names the CHANGELOG's `## Unreleased` section after the version;
4. writes `release.json`: `{ "version", "minRequiredVersion", "message" }`.

It then runs the tests and `claude plugin validate`, commits, tags `vX.Y.Z`, pushes the tag, creates the GitHub Release with `release.json`, `install.sh` and `install.ps1` attached, marked Latest, and moves `main` to that commit.

## Who can change `main` and the tags

Two rulesets guard what Claude Code installs from:

- **main**: changes arrive only by a pull request with one approval and the checks green. No force-push, no deletion. Nobody pushes to `main` directly.
- **release tags** (`v*`): nobody creates, moves or deletes one by hand.

Only the publish workflow's deploy key gets past both. Its private key is the `RELEASE_DEPLOY_KEY` secret of the `release` environment, which hands it only to runs on `main`, and the workflow stops unless the person who started it is a repository admin.

## How Claude Code finds the release

Claude Code reads `.claude-plugin/marketplace.json` on `main`: `"source": { "source": "url", "url": "…/unifyapps-headless-claude.git", "ref": "vX.Y.Z" }`, and installs that tag. It updates only when the version changes; the version and the catalogue's `ref` change together, only in a release. `install.sh` and `install.ps1` install GitHub's Latest release.

## Required updates

Every copy reads `release.json` from the Latest release (`https://github.com/unify-apps/unifyapps-headless-claude/releases/latest/download/release.json`) when a session starts and before tool calls, at most once an hour (`scripts/lib/update-check.mjs`). Below `minRequiredVersion`, the session start says to update, with the command, and every tenant tool call is refused with `UPDATE_REQUIRED` before anything is sent. Below `version` only, the session start mentions the update once. When GitHub cannot be reached, nothing is blocked.

A normal release keeps the minimum the previous release set, so it never lifts a forced update.
