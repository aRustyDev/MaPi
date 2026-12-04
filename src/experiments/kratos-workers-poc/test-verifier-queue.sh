#!/usr/bin/env bash
set -euo pipefail
# Local synthetic test; archives the pinned source and never uses hosted state.
[[ $# == 1 ]] || { echo 'usage: test-verifier-queue.sh <kratos-source-checkout>' >&2; exit 2; }
here=$(cd "$(dirname "$0")" && pwd -P); source=$(cd "$1" && pwd -P)
pin=9d7085948039ffb8960160d4979f71527b5cf4d5
[[ $(git -C "$source" rev-parse 'v26.2.0^{commit}') == "$pin" ]] || { echo 'wrong Kratos source' >&2; exit 1; }
tmp=$(mktemp -d "${TMPDIR:-/tmp}/kratos-verifier-queue.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/source/cmd/mapi-verifier"
git -C "$source" archive "$pin" | tar -x -C "$tmp/source"
cp "$here/verifier.go.in" "$tmp/source/cmd/mapi-verifier/main.go"
GOTOOLCHAIN=go1.26.9 CGO_ENABLED=0 go -C "$tmp/source" build -mod=readonly -o "$tmp/verifier" ./cmd/mapi-verifier
node "$here/verifier-queue.test.mjs" "$tmp/verifier"
