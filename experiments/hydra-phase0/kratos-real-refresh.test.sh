#!/bin/bash
set -euo pipefail
: "${PG_TEST_MODULE:?absolute path to pg module required}"
: "${HYDRA_SOURCE:?path to Hydra git checkout required}"
fixture=$(mktemp -d "${TMPDIR:-/tmp}/mapi-registration-hydra.XXXXXX")
container=''; hydra_pid=''
cleanup() {
  if [[ -n "$hydra_pid" ]]; then kill "$hydra_pid" 2>/dev/null || true; wait "$hydra_pid" 2>/dev/null || true; fi
  if [[ -n "$container" ]]; then docker rm -f "$container" >/dev/null 2>&1 || true; fi
  rm -rf "$fixture"
}
trap cleanup EXIT
chmod 700 "$fixture"
pin=0b84568fffccf151dc5e6c7955fdfb738555bf4b
[[ "$(git -C "$HYDRA_SOURCE" rev-parse 'v26.2.0^{commit}')" = "$pin" ]]
mkdir "$fixture/source"
git -C "$HYDRA_SOURCE" archive "$pin" | tar -x -C "$fixture/source"
GOCACHE="${MAPI_HYDRA_GO_CACHE:-$fixture/go-cache}" GOTOOLCHAIN=go1.26.9 go -C "$fixture/source" build -o "$fixture/hydra" .
HYDRA_NATIVE="$fixture/hydra"
experiments/hydra-phase0/build.sh "$HYDRA_SOURCE" "$fixture/phase0"
export MAPI_HYDRA_BUILD="$fixture/phase0"
password=$(openssl rand -hex 24)
secret=$(openssl rand -hex 32)
client_secret=$(openssl rand -hex 32)
container=$(docker run --rm -d -e POSTGRES_PASSWORD="$password" -e POSTGRES_DB=mapi_registration -p 127.0.0.1::5432 postgres:17-alpine)
port=$(docker port "$container" 5432/tcp | awk -F: '{print $NF}')
for _ in $(seq 1 40); do if docker exec "$container" pg_isready -U postgres -d mapi_registration >/dev/null 2>&1; then break; fi; sleep 1; done
ports=$(python3 - <<'PY'
import socket
with socket.socket() as a, socket.socket() as b:
 a.bind(('127.0.0.1',0)); b.bind(('127.0.0.1',0)); print(a.getsockname()[1],b.getsockname()[1])
PY
)
read -r admin_port public_port <<< "$ports"
export DSN="postgres://postgres:$password@127.0.0.1:$port/mapi_registration?sslmode=disable"
export PG_TEST_DSN="$DSN" SECRETS_SYSTEM="$secret" URLS_SELF_ISSUER="https://hydra-phase0.invalid"
export SERVE_ADMIN_HOST=127.0.0.1 SERVE_PUBLIC_HOST=127.0.0.1 SERVE_ADMIN_PORT="$admin_port" SERVE_PUBLIC_PORT="$public_port"
export URLS_LOGIN="http://127.0.0.1:$public_port/fixture-login" URLS_CONSENT="http://127.0.0.1:$public_port/fixture-consent"
"$HYDRA_NATIVE" migrate sql up -e -y > "$fixture/migrate.log" 2>&1
"$HYDRA_NATIVE" serve all --dev > "$fixture/hydra.log" 2>&1 & hydra_pid=$!
ready=false
for _ in $(seq 1 40); do
  if ! kill -0 "$hydra_pid" 2>/dev/null; then break; fi
  if lsof -nP -a -p "$hydra_pid" -iTCP:"$admin_port" -sTCP:LISTEN >/dev/null 2>&1 && curl -fsS -o /dev/null "http://127.0.0.1:$admin_port/health/ready"; then ready=true; break; fi
  sleep 1
done
[[ "$ready" = true ]] || { echo 'Hydra fixture unavailable' >&2; exit 1; }
"$HYDRA_NATIVE" create oauth2-client -e "http://127.0.0.1:$admin_port" --id mapi-registration-test --secret "$client_secret" --grant-type authorization_code,refresh_token --response-type code --scope openid,offline_access --redirect-uri http://127.0.0.1/callback --token-endpoint-auth-method client_secret_basic --format json > "$fixture/client.json"
export HYDRA_TEST_SYSTEM_SECRET="$secret"
export HYDRA_TEST_ADMIN="http://127.0.0.1:$admin_port" HYDRA_TEST_PUBLIC="http://127.0.0.1:$public_port" HYDRA_TEST_CLIENT_SECRET="$client_secret"
node experiments/hydra-phase0/kratos-real-refresh.test.mjs
