#!/usr/bin/env bash
set -euo pipefail
# Disposable loopback database only. Pass a checksum-verified Kratos v26.2.0 binary.
[[ $# == 1 ]] || { echo 'usage: courier-postgres-test.sh <stock-kratos-binary>' >&2; exit 2; }
binary=$1
[[ $("$binary" version 2>&1) == *v26.2.0* ]] || { echo 'wrong Kratos binary' >&2; exit 1; }
container=''
cleanup() { [[ -z $container ]] || docker rm -f "$container" >/dev/null 2>&1 || true; }
trap cleanup EXIT
container=$(docker run -d --rm --tmpfs /var/lib/postgresql/data:rw,size=512m -e POSTGRES_PASSWORD=synthetic -p 127.0.0.1::5432 postgres:17-alpine)
for _ in {1..60}; do docker exec "$container" pg_isready -U postgres >/dev/null 2>&1 && break; sleep 1; done
docker exec "$container" pg_isready -U postgres >/dev/null
port=$(docker port "$container" 5432/tcp | sed 's/.*://')
DSN="postgres://postgres:synthetic@127.0.0.1:$port/postgres?sslmode=disable" "$binary" migrate sql -e --yes >/dev/null 2>&1
MAPI_COURIER_PG_CONTAINER="$container" node "$(dirname "$0")/courier-postgres.test.mjs"

docker exec -i "$container" psql -X -q -v ON_ERROR_STOP=1 -U postgres < "$(dirname "$0")/courier-lease.sql"
MAPI_COURIER_PG_CONTAINER="$container" node "$(dirname "$0")/courier-lease-postgres.test.mjs"

docker exec "$container" psql -q -U postgres -c "DELETE FROM mapi_courier_leases; UPDATE courier_messages SET status=1 WHERE id='10000000-0000-0000-0000-000000000001'"
MAPI_COURIER_FIXTURE_DSN="postgres://postgres:synthetic@127.0.0.1:$port/postgres?sslmode=disable" node "$(dirname "$0")/operator/courier-db.test.mjs"
