#!/usr/bin/env bash
set -euo pipefail
# Disposable local databases only. Requires Docker, a pinned Kratos checkout,
# the checksum-verified stock v26.2.0 binary, and Go 1.26.9.
if [[ $# != 2 ]]; then echo 'usage: identity-postgres-test.sh <pinned-checkout> <stock-kratos-binary>' >&2; exit 2; fi
checkout=$(cd "$1" && pwd -P); binary=$(cd "$(dirname "$2")" && pwd -P)/$(basename "$2")
pin=9d7085948039ffb8960160d4979f71527b5cf4d5
[[ $(git -C "$checkout" rev-parse 'v26.2.0^{commit}') == "$pin" ]] || { echo 'wrong Kratos source' >&2; exit 1; }
[[ $("$binary" version 2>&1) == *v26.2.0* ]] || { echo 'wrong Kratos binary version' >&2; exit 1; }
root=$(cd "$(dirname "$0")/../../.." && pwd -P)
tmp=$(mktemp -d "${TMPDIR:-/tmp}/mapi-identity-pg.XXXXXXXX")
container=''
cleanup() { if [[ -n $container ]]; then docker rm -f "$container" >/dev/null 2>&1 || true; fi; rm -rf "$tmp"; }
trap cleanup EXIT
mkdir -p "$tmp/source"
git -C "$checkout" archive "$pin" | tar -x -C "$tmp/source"
mkdir -p "$tmp/source/mapiidentity"
cp "$root/src/workers/kratos/identity-postgres.go.in" "$tmp/source/mapiidentity/identity.go"
cp "$root/src/workers/kratos/identity-read.go.in" "$tmp/source/mapiidentity/identity_read.go"
cp "$root/src/workers/kratos/identity-postgres_test.go.in" "$tmp/source/mapiidentity/identity_test.go"
container=$(docker run -d --rm --tmpfs /var/lib/postgresql/data:rw,size=512m -e POSTGRES_PASSWORD=synthetic -p 127.0.0.1::5432 postgres:17-alpine)
for _ in {1..60}; do if docker exec "$container" pg_isready -U postgres >/dev/null 2>&1; then break; fi; sleep 1; done
docker exec "$container" pg_isready -U postgres >/dev/null
docker exec "$container" createdb -U postgres org_a
docker exec "$container" createdb -U postgres org_b
port=$(docker port "$container" 5432/tcp | sed 's/.*://')
a="postgres://postgres:synthetic@127.0.0.1:$port/org_a?sslmode=disable"
b="postgres://postgres:synthetic@127.0.0.1:$port/org_b?sslmode=disable"
DSN="$a" "$binary" migrate sql -e --yes >"$tmp/migrate.log" 2>&1 || { cat "$tmp/migrate.log" >&2; exit 1; }
DSN="$b" "$binary" migrate sql -e --yes >"$tmp/migrate.log" 2>&1 || { cat "$tmp/migrate.log" >&2; exit 1; }
export MAPI_DSN_A="$a" MAPI_DSN_B="$b" MAPI_SCHEMA_URL="file://$root/src/experiments/kratos-workers-poc/identity.schema.json"
GOTOOLCHAIN=go1.26.9 go -C "$tmp/source" test ./mapiidentity -count=1 -v
