#!/bin/bash
set -euo pipefail
: "${PG_TEST_MODULE:?absolute path to pg module required}"
container=''
cleanup() { if [[ -n "$container" ]]; then docker rm -f "$container" >/dev/null 2>&1 || true; fi; }
trap cleanup EXIT
password=$(openssl rand -hex 24)
container=$(docker run --rm -d -e POSTGRES_PASSWORD="$password" -e POSTGRES_DB=mapi_registration -p 127.0.0.1::5432 postgres:17-alpine)
port=$(docker port "$container" 5432/tcp | awk -F: '{print $NF}')
for _ in $(seq 1 40); do
  if docker exec "$container" pg_isready -U postgres -d mapi_registration >/dev/null 2>&1; then break; fi
  sleep 1
done
export PG_TEST_DSN="postgres://postgres:$password@127.0.0.1:$port/mapi_registration?sslmode=disable"
node experiments/hydra-phase0/registration-postgres.test.mjs
