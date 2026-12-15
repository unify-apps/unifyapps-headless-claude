#!/usr/bin/env bash
# Legacy. Nothing in this version runs it: manifests, hooks and skills start
# `node` directly (scripts/lib/runtime-path.mjs does what runtime.sh did). Kept
# because files at the top of scripts/ are called by path, and a command an
# older version wrote may still name it.
set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$DIR/runtime.sh"
# Git Bash on Windows turns a word such as /mcp/object into a Windows path before
# Node sees it. This names the words it leaves alone; other systems ignore it.
export MSYS2_ARG_CONV_EXCL="${MSYS2_ARG_CONV_EXCL:+$MSYS2_ARG_CONV_EXCL;}/mcp/"
exec node "$@"
