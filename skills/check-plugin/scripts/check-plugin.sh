#!/usr/bin/env bash
# Starts check-plugin.mjs on macOS and Linux, and makes the report itself when Node
# is missing, too old or cannot run it. Uses nothing of the plugin. Arguments are
# check-plugin.mjs's own.
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FOLDER="${UA_HOME:-$HOME/.unifyapps-solutions}"
INSTALL="curl -fsSL https://github.com/unify-apps/unifyapps-headless-claude/releases/latest/download/install.sh | bash"
# Not put on PATH: the check says whether the app finds "node" there.
NODE="$(command -v node || true)"
[ -n "$NODE" ] || [ ! -x "$FOLDER/runtime/node/bin/node" ] || NODE="$FOLDER/runtime/node/bin/node"

# One line that is safe inside JSON, without the home folder or the user's name.
clean() {
  local text
  text="$(printf '%s' "$1" | LC_ALL=C tr '\n\r\t' '   ' | LC_ALL=C tr -cd '[:print:]' | LC_ALL=C tr -d '"\\' | LC_ALL=C cut -c1-1200)"
  [ ${#HOME} -le 1 ] || text="${text//"$HOME"/<home>}"
  [ ${#USER} -le 2 ] || text="${text//"$USER"/<user>}"
  printf '%s' "$text"
}

problem() { # code, what was found, who, the fix, the report's file name
  local found system options json text place saved=null
  found="$(clean "$2")"; system="$(clean "$(uname -srm 2>/dev/null)")"; options="$(clean "${NODE_OPTIONS:-not set}")"
  json="$(printf '"format":1,"complete":false,"count":{"works":0,"fails":1,"not checked":0},"next":[{"order":1,"step":"node","title":"Node","code":"%s","found":"%s","who":"%s","fix":"%s"}],"rows":[],"system":{"system":"%s","nodeOptions":"%s"}' "$1" "$found" "$3" "$4" "$system" "$options")"
  text="$(printf 'UnifyApps Headless check\n\nWHAT TO DO\n1. Node (%s). Fix (%s): %s\n   %s\n\nTHIS COMPUTER\nsystem: %s\nnodeOptions: %s\n' "$1" "$3" "$4" "$found" "$system" "$options")"
  for place in "$FOLDER" "${TMPDIR:-/tmp}" /tmp; do
    mkdir -p "$place" 2>/dev/null
    if (umask 077; printf '{%s}\n' "$json" > "$place/$5.json" && printf '%s\n' "$text" > "$place/$5.txt") 2>/dev/null; then
      saved="{\"json\":\"$place/$5.json\",\"text\":\"$place/$5.txt\"}"
      break
    fi
  done
  printf '{%s,"report":%s,"created":null,"chat":null}\n' "$json" "$saved"
  exit 1
}

AGAIN="Then quit the app fully and open it again."
REPORT=check-plugin-report
[ -n "$NODE" ] || problem NODE_MISSING "Node is not on PATH, and every UnifyApps Headless server needs it." you "Run this in a terminal: $INSTALL. $AGAIN" $REPORT
version="$("$NODE" --version 2>&1)" || {
  [ -z "${NODE_OPTIONS:-}" ] || problem NODE_OPTIONS "Node does not start: $version" you "Remove the environment variable NODE_OPTIONS, or update Node. $AGAIN" $REPORT
  problem NODE_BLOCKED "Node does not start: $version" IT "Allow Node to run on this computer." $REPORT
}
major="${version##*$'\n'}"; major="${major#v}"; major="${major%%.*}"
case "$major" in *[!0-9]*|'') ;; *) [ "$major" -ge 22 ] || problem NODE_TOO_OLD "Node $version is older than 22." you "Run this in a terminal: $INSTALL. $AGAIN" $REPORT ;; esac

# Its answer goes straight out; its errors are kept. 3 and 4 are its own exit
# codes, and anything else means it stopped before it answered.
exec 3>&1
out="$("$NODE" "$HERE/check-plugin.mjs" "$@" 2>&1 >&3)"; status=$?
case $status in 3) exit 0 ;; 4) exit 1 ;; esac
[ ${#out} -le 1200 ] || out="${out: -1200}"
# A name of its own, so a report check-plugin.mjs saved before it stopped is kept.
problem CHECK_CRASHED "The check itself stopped with exit code $status. It said: $out" you "Install the plugin again. If it stays, send UnifyApps this report." check-plugin-crash
