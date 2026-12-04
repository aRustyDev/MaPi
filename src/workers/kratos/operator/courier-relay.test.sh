#!/usr/bin/env bash
set -euo pipefail
[[ $# == 2 ]] || { echo 'usage: courier-relay.test.sh <stock-kratos-binary> <wrangler-binary>' >&2; exit 2; }
binary=$1; wrangler=$2
[[ $("$binary" version 2>&1) == *v26.2.0* ]] || exit 1
here=$(cd "$(dirname "$0")" && pwd -P)
tmp=$(mktemp -d /private/tmp/mapi-courier-relay.XXXXXXXX); container=''; worker=''
cleanup() { [[ -z $worker ]] || { kill "$worker" 2>/dev/null || true; wait "$worker" 2>/dev/null || true; }; [[ -z $container ]] || docker rm -f "$container" >/dev/null 2>&1 || true; rm -rf "$tmp"; }
trap cleanup EXIT
container=$(docker run -d --rm --tmpfs /var/lib/postgresql/data:rw,size=512m -e POSTGRES_PASSWORD=synthetic -p 127.0.0.1::5432 postgres:17-alpine)
for _ in {1..60}; do docker exec "$container" pg_isready -U postgres >/dev/null 2>&1 && break; sleep 1; done
port=$(docker port "$container" 5432/tcp | awk -F: '{print $NF}')
dsn="postgres://postgres:synthetic@127.0.0.1:$port/postgres?sslmode=disable"
DSN="$dsn" "$binary" migrate sql -e --yes >"$tmp/migrate.log" 2>&1
docker exec -i "$container" psql -q -U postgres -v ON_ERROR_STOP=1 < "$here/../courier-lease.sql"
docker exec -i "$container" psql -q -U postgres -v ON_ERROR_STOP=1 <<'SQL'
INSERT INTO networks (id,created_at,updated_at) VALUES ('00000000-0000-0000-0000-000000000001',now(),now()) ON CONFLICT DO NOTHING;
INSERT INTO courier_messages (id,nid,type,status,body,subject,recipient,created_at,updated_at) VALUES
('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001',1,1,'synthetic','synthetic','synthetic',now(),now()),
('10000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001',1,1,'synthetic','synthetic','synthetic',now(),now());
CREATE TABLE fixture_claim_attempts (message_id uuid NOT NULL);
CREATE FUNCTION fixture_claim_attempt() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN INSERT INTO fixture_claim_attempts VALUES (NEW.message_id); RETURN NEW; END $$;
CREATE TRIGGER fixture_claim_attempt BEFORE INSERT ON mapi_courier_leases FOR EACH ROW EXECUTE FUNCTION fixture_claim_attempt();
SQL
start() {
 XDG_CONFIG_HOME="$tmp/config" CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_KRATOS_POSTGRES="$dsn" "$wrangler" dev --config "$here/courier-relay.test.wrangler.jsonc" --local --test-scheduled --ip 127.0.0.1 --port 18981 --persist-to "$tmp/data" --log-level error >"$tmp/worker.log" 2>&1 & worker=$!
 for _ in {1..60}; do curl -s http://127.0.0.1:18981/ >/dev/null && return; kill -0 "$worker" 2>/dev/null || { cat "$tmp/worker.log" >&2; exit 1; }; sleep 1; done; return 1
}
stop() { kill "$worker"; wait "$worker" 2>/dev/null || true; worker=''; }
tick() { curl -fsS 'http://127.0.0.1:18981/cdn-cgi/handler/scheduled' >/dev/null; }
count() { docker exec "$container" psql -qAt -U postgres -c 'SELECT count(*) FROM mapi_courier_leases'; }
wait_count() { for _ in {1..30}; do [[ $(count) == "$1" ]] && return; sleep 1; done; cat "$tmp/worker.log" >&2; return 1; }
start
tick
wait_count 1
first=$(docker exec "$container" psql -qAt -U postgres -c "SELECT token FROM mapi_courier_leases WHERE message_id='10000000-0000-0000-0000-000000000001'")
[[ -n $first ]]
stop
start
tick
wait_count 2
# Resume after the second full page wraps, then redispatch the first ID.
tick
tick
for _ in {1..30}; do [[ $(docker exec "$container" psql -qAt -U postgres -c "SELECT count(*) FROM fixture_claim_attempts WHERE message_id='10000000-0000-0000-0000-000000000001'") -ge 2 ]] && break; sleep 1; done
[[ $(docker exec "$container" psql -qAt -U postgres -c "SELECT count(*) FROM fixture_claim_attempts WHERE message_id='10000000-0000-0000-0000-000000000001'") -ge 2 ]]
[[ $(docker exec "$container" psql -qAt -U postgres -c "SELECT token FROM mapi_courier_leases WHERE message_id='10000000-0000-0000-0000-000000000001'") == "$first" ]]
echo 'PASS scheduled Queue relay, duplicate lease and durable cursor restart'
