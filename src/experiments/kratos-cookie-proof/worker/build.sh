#!/usr/bin/env bash
set -euo pipefail
[[ $# == 2 ]] || { echo 'usage: build.sh <pinned-kratos-checkout> <output>' >&2; exit 2; }
here=$(cd "$(dirname "$0")" && pwd -P); source=$(cd "$1" && pwd -P); mkdir -p "$2"; output=$(cd "$2" && pwd -P)
pin=9d7085948039ffb8960160d4979f71527b5cf4d5
[[ $(git -C "$source" rev-parse 'v26.2.0^{commit}') == "$pin" ]] || exit 1
tmp=$(mktemp -d "${TMPDIR:-/tmp}/kratos-cookie-worker.XXXXXXXX"); trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/source/mapi-cookie-proof" "$tmp/source/cmd/mapi-cookie-worker"
git -C "$source" archive "$pin" | tar -x -C "$tmp/source"
cp "$here/../cookie.go.in" "$tmp/source/mapi-cookie-proof/cookie.go"
mkdir -p "$tmp/source/cmd/mapi-cookie-fixture"
cp "$here/fixture.go" "$tmp/source/cmd/mapi-cookie-fixture/main.go"
GOTOOLCHAIN=go1.26.9 CGO_ENABLED=0 go -C "$tmp/source" build -mod=readonly -o "$output/cookie-fixture" ./cmd/mapi-cookie-fixture
cp "$here/main.go" "$tmp/source/cmd/mapi-cookie-worker/main.go"
GOTOOLCHAIN=go1.26.9 CGO_ENABLED=0 GOOS=js GOARCH=wasm go -C "$tmp/source" build -mod=readonly -ldflags='-s -w -buildid=' -o "$output/cookie.wasm" ./cmd/mapi-cookie-worker
root=$(GOTOOLCHAIN=go1.26.9 go env GOROOT)
cp "$root/lib/wasm/wasm_exec.js" "$here/worker.mjs" "$output/"
