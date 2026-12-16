#!/bin/sh
# Local engine control only. No host mounts, ports, registry pulls or serving DSN.
set -eu
image=$(docker image inspect postgres:17-alpine --format '{{.Id}}')
name="kratos-pg-cancel-$(node -p 'crypto.randomUUID()')"
printf 'PostgreSQL control image %s\n' "$image"
docker run --pull=never --rm -i --network=none --name "$name" --user postgres \
  --tmpfs /tmp:rw,nosuid,nodev,mode=1777 --tmpfs /var/lib/postgresql/data:rw,mode=1777 \
  --entrypoint sh "$image" -eu <<'FIXTURE'
export PGHOST=/tmp PGDATABASE=postgres PGDATA=/tmp/db
initdb -D "$PGDATA" --auth-local=trust --auth-host=reject --no-sync >/dev/null
pg_ctl -w -t 10 -D "$PGDATA" -l /tmp/postgres.log -o "-k /tmp -c listen_addresses='' -c statement_timeout=15000" start >/dev/null
trap 'pg_ctl -w -t 10 -m immediate stop >/dev/null' EXIT
sql() { psql -XAtq -v ON_ERROR_STOP=1 -c "$1"; }
sql 'CREATE TABLE claims (owner text PRIMARY KEY); CREATE TABLE audit (owner text PRIMARY KEY);'
# Stop only a statement observed to be running, after the first write.
PGAPPNAME=cancel_probe psql -Xq -v ON_ERROR_STOP=1 -v VERBOSITY=verbose > /tmp/probe.log 2>&1 <<'SQL' &
BEGIN;
INSERT INTO claims VALUES ('interrupted');
INSERT INTO audit SELECT 'interrupted' FROM pg_sleep(30);
COMMIT;
SQL
client=$!
attempt=0
while :; do
  target=$(sql "SELECT pid FROM pg_stat_activity WHERE application_name='cancel_probe' AND state='active' AND wait_event='PgSleep' AND query LIKE 'INSERT INTO audit %'")
  [ -n "$target" ] && break
  attempt=$((attempt+1))
  [ "$attempt" -lt 100 ] || { echo 'missing active query'; exit 1; }
  sleep 0.05
done
sql "BEGIN; INSERT INTO claims VALUES ('neighbor'); INSERT INTO audit VALUES ('neighbor'); COMMIT;"
[ "$(sql "SELECT pg_cancel_backend($target)")" = t ]
rc=0
wait "$client" || rc=$?
[ "$rc" -eq 3 ]
grep -q '57014:  canceling statement due to user request\|57014: canceling statement due to user request' /tmp/probe.log || { cat /tmp/probe.log; exit 1; }
for table in claims audit; do
  [ "$(sql "SELECT owner FROM $table")" = neighbor ]
done
sql "BEGIN; INSERT INTO claims VALUES ('interrupted'); INSERT INTO audit VALUES ('interrupted'); COMMIT;"
[ "$(sql 'SELECT count(*) FROM claims JOIN audit USING (owner)')" = 2 ]
echo 'PASS active statement canceled (57014), transaction rolled back, neighbor committed, retry committed once'
FIXTURE
remaining=$(docker ps -aq --filter "name=^/${name}$")
test -z "$remaining"
echo 'PASS disposable container absent'
