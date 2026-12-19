#!/bin/sh
# Container payload only, passed to sh -c by the disposable controls.
set -eu
[ -f /.dockerenv ] && [ "$(id -un)" = postgres ] || exit 1
export PGHOST=/tmp PGDATABASE=postgres PGDATA=/tmp/db
initdb -D "$PGDATA" --auth-local=trust --auth-host=reject --no-sync >/dev/null
pg_ctl -w -t 10 -D "$PGDATA" -l /tmp/postgres.log -o "-k /tmp -c listen_addresses='' -c statement_timeout=15000" start >/dev/null
trap 'pg_ctl -w -t 10 -m immediate stop >/dev/null' EXIT
sql() { psql -XAtq -v ON_ERROR_STOP=1 -c "$1"; }
sql 'CREATE TABLE claims (owner text PRIMARY KEY); CREATE TABLE audit (owner text PRIMARY KEY);'
# Stop only a statement observed to be running, after the first write.
# The disconnect control opts into server-side connection checks for the
# synthetic client only. The normal and bridge modes still cancel explicitly.
if [ "${1:-}" = disconnect ]; then
  export PGOPTIONS='-c client_connection_check_interval=100'
elif [ "${1:-}" = timeout ]; then
  # Exercise the server deadline independently of host cancellation.
  # Only this client gets the shorter timeout.
  export PGOPTIONS='-c statement_timeout=3000'
fi
PGAPPNAME=cancel_probe psql -Xq -v ON_ERROR_STOP=1 -v VERBOSITY=verbose > /tmp/probe.log 2>&1 <<'SQL' &
BEGIN;
INSERT INTO claims VALUES ('interrupted');
INSERT INTO audit SELECT 'interrupted' FROM pg_sleep(30);
COMMIT;
SQL
client=$!
unset PGOPTIONS
attempt=0
while :; do
  target=$(sql "SELECT pid FROM pg_stat_activity WHERE application_name='cancel_probe' AND state='active' AND wait_event='PgSleep' AND query LIKE 'INSERT INTO audit %'")
  [ -n "$target" ] && break
  attempt=$((attempt+1))
  [ "$attempt" -lt 100 ] || { echo 'missing active query'; exit 1; }
  sleep 0.05
done
sql "BEGIN; INSERT INTO claims VALUES ('neighbor'); INSERT INTO audit VALUES ('neighbor'); COMMIT;"
if [ "${1:-}" = "hold" ]; then
  # Only the host-side local socket adapter can release this barrier.
  printf '%s\n' ACTIVE
  IFS= read -r command
  [ "$command" = CANCEL ]
  [ "$(sql "SELECT count(*) FROM pg_stat_activity WHERE pid=$target AND state='active' AND wait_event='PgSleep'")" = 1 ]
fi
if [ "${1:-}" = disconnect ]; then
  # Close only this disposable psql client mid-transaction. Require its
  # backend to disappear well before the 15 second statement timeout.
  kill -KILL "$client"
  rc=0
  wait "$client" 2>/dev/null || rc=$?
  [ "$rc" -gt 128 ]
  deadline=$(( $(date +%s) + 5 ))
  while [ "$(sql "SELECT count(*) FROM pg_stat_activity WHERE pid=$target")" != 0 ]; do
    [ "$(date +%s)" -lt "$deadline" ] || { echo 'disconnect did not release backend'; exit 1; }
    sleep 0.05
  done
elif [ "${1:-}" = timeout ]; then
  rc=0
  wait "$client" || rc=$?
  [ "$rc" -eq 3 ]
  # PostgreSQL uses 57014 for both cancellation and timeout. Check the cause.
  grep -Eq '57014: +canceling statement due to statement timeout' /tmp/probe.log || { cat /tmp/probe.log; exit 1; }
else
  [ "$(sql "SELECT pg_cancel_backend($target)")" = t ]
  rc=0
  wait "$client" || rc=$?
  [ "$rc" -eq 3 ]
  grep -q '57014:  canceling statement due to user request\|57014: canceling statement due to user request' /tmp/probe.log || { cat /tmp/probe.log; exit 1; }
fi
for table in claims audit; do
  [ "$(sql "SELECT owner FROM $table")" = neighbor ]
done
sql "BEGIN; INSERT INTO claims VALUES ('interrupted'); INSERT INTO audit VALUES ('interrupted'); COMMIT;"
[ "$(sql 'SELECT count(*) FROM claims JOIN audit USING (owner)')" = 2 ]
if [ "${1:-}" = disconnect ]; then
  echo 'PASS psql disconnect detected with 100ms checks, backend gone, transaction rolled back, neighbor committed, retry committed once'
elif [ "${1:-}" = timeout ]; then
  echo 'PASS server statement timeout (57014), transaction rolled back, neighbor committed, retry committed once'
else
  echo 'PASS active statement canceled (57014), transaction rolled back, neighbor committed, retry committed once'
fi
