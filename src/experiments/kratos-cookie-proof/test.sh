#!/usr/bin/env bash
set -euo pipefail
[[ $# == 2 ]] || { echo 'usage: test.sh <pinned-kratos-checkout> <stock-kratos-binary>' >&2; exit 2; }
source=$(cd "$1" && pwd -P); here=$(cd "$(dirname "$0")" && pwd -P)
pin=9d7085948039ffb8960160d4979f71527b5cf4d5
[[ $(git -C "$source" rev-parse 'v26.2.0^{commit}') == "$pin" ]] || exit 1
tmp=$(mktemp -d "${TMPDIR:-/tmp}/kratos-cookie-proof.XXXXXXXX"); container=''; trap '[[ -z $container ]] || docker rm -f "$container" >/dev/null 2>&1 || true; rm -rf "$tmp"' EXIT
container=$(docker run -d --rm --tmpfs /var/lib/postgresql/data:rw,size=512m -e POSTGRES_PASSWORD=synthetic -p 127.0.0.1::5432 postgres:17-alpine)
for _ in {1..60}; do docker exec "$container" pg_isready -U postgres >/dev/null 2>&1 && break; sleep 1; done
port=$(docker port "$container" 5432/tcp | awk -F: '{print $NF}')
DSN="postgres://postgres:synthetic@127.0.0.1:$port/postgres?sslmode=disable" "$2" migrate sql -e --yes >"$tmp/migrate.log" 2>&1
mkdir -p "$tmp/source/mapi-cookie-proof"
git -C "$source" archive "$pin" | tar -x -C "$tmp/source"
cp "$here/cookie.go.in" "$tmp/source/mapi-cookie-proof/cookie.go"
cp "$here/cookie_test.go.in" "$tmp/source/mapi-cookie-proof/cookie_test.go"
MAPI_COOKIE_DSN="postgres://postgres:synthetic@127.0.0.1:$port/postgres?sslmode=disable" MAPI_SCHEMA_URL="file://$here/../kratos-workers-poc/identity.schema.json" GOTOOLCHAIN=go1.26.9 go -C "$tmp/source" test ./mapi-cookie-proof -count=1
