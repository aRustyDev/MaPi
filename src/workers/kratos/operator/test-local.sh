#!/usr/bin/env bash
set -euo pipefail
# Disposable local test only: checksum-verified stock v26.2.0 Kratos binary.
[[ $# == 2 ]] || { echo 'usage: test-local.sh <stock-kratos-binary> <wrangler-binary>' >&2; exit 2; }
binary=$1; wrangler=$2
[[ $("$binary" version 2>&1) == *v26.2.0* ]] || { echo 'wrong Kratos binary' >&2; exit 1; }
here=$(cd "$(dirname "$0")" && pwd -P); root=$(cd "$here/../../../.." && pwd -P)
tmp=$(mktemp -d /private/tmp/mapi-223-test.XXXXXXXX); container=''; worker=''
cleanup() { [[ -z $worker ]] || { kill "$worker" 2>/dev/null || true; wait "$worker" 2>/dev/null || true; }; [[ -z $container ]] || docker rm -f "$container" >/dev/null 2>&1 || true; rm -rf "$tmp"; }
trap cleanup EXIT
if lsof -nP -iTCP:18979 -sTCP:LISTEN >/dev/null 2>&1; then echo 'fixture port already in use' >&2; exit 1; fi
container=$(docker run -d --rm --tmpfs /var/lib/postgresql/data:rw,size=512m -e POSTGRES_PASSWORD=synthetic -p 127.0.0.1::5432 postgres:17-alpine)
for _ in {1..60}; do docker exec "$container" pg_isready -U postgres >/dev/null 2>&1 && break; sleep 1; done
docker exec "$container" pg_isready -U postgres >/dev/null
port=$(docker port "$container" 5432/tcp | awk -F: '{print $NF}')
dsn="postgres://postgres:synthetic@127.0.0.1:$port/postgres?sslmode=disable"
DSN="$dsn" "$binary" migrate sql -e --yes >"$tmp/migrate.log" 2>&1
docker exec -i "$container" psql -q -U postgres -d postgres -v ON_ERROR_STOP=1 < "$here/fixture.sql"
[[ $(docker exec "$container" psql -qAt -U postgres -d postgres -c "SELECT count(*) FROM sessions WHERE identity_id IN ('10000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002')") == 0 ]] || { echo 'unexpected fixture sessions' >&2; exit 1; }
reader_dsn="postgres://mapi_operator:synthetic-reader@127.0.0.1:$port/postgres?sslmode=disable"
cd "$root"
XDG_CONFIG_HOME="$tmp/config" CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_KRATOS_POSTGRES="$reader_dsn" "$wrangler" dev --config "$here/test.wrangler.jsonc" --config "$here/engine.wrangler.jsonc" --local --ip 127.0.0.1 --port 18979 --persist-to "$tmp/data" --log-level error >"$tmp/worker.log" 2>&1 &
worker=$!
for _ in {1..60}; do if curl -s -X POST http://127.0.0.1:18979/ -d '{}' >/dev/null; then break; fi; kill -0 "$worker" 2>/dev/null || { cat "$tmp/worker.log" >&2; exit 1; }; sleep 1; done
MAPI_OPERATOR_FIXTURE_CONTAINER="$container" node "$here/test.mjs"
