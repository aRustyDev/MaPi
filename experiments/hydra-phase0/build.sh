#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 2 ]]; then
  echo "usage: build.sh <upstream Hydra checkout> <output directory>" >&2
  exit 2
fi

spike_dir=$(cd "$(dirname "$0")" && pwd -P)
upstream=$(cd "$1" && pwd -P)
mkdir -p "$2"
output=$(cd "$2" && pwd -P)
pin=0b84568fffccf151dc5e6c7955fdfb738555bf4b
test "$(git -C "$upstream" rev-parse 'v26.2.0^{commit}')" = "$pin"
compact=${MAPI_HYDRA_COMPACT:-0}
if [[ "$compact" != 0 && "$compact" != 1 ]]; then
  echo "MAPI_HYDRA_COMPACT must be 0 or 1" >&2
  exit 2
fi
if [[ "$compact" == 1 ]]; then
  : "${MAPI_HYDRA_GARBLE:?compact build requires a pinned garble v0.17.0 binary}"
  : "${MAPI_HYDRA_WASM_OPT:?compact build requires Binaryen 133}"
  garble_version=$("$MAPI_HYDRA_GARBLE" version)
  [[ "${garble_version%%$'\n'*}" == 'mvdan.cc/garble v0.17.0' ]]
fi

scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
mkdir -p "$scratch/source"
git -C "$upstream" archive "$pin" | tar -x -C "$scratch/source"
source_dir="$scratch/source"
go_runtime=$(GOTOOLCHAIN=go1.26.9 go env GOROOT)
go_command="$go_runtime/bin/go"
export GOTOOLCHAIN=local
export GOMODCACHE="${MAPI_HYDRA_MODULE_CACHE:-$output/go-mod}"
export GOCACHE="${MAPI_HYDRA_GO_CACHE:-$output/go-cache}"
"$go_command" -C "$source_dir" mod download github.com/docker/go-connections
docker_module=$("$go_command" -C "$source_dir" list -mod=readonly -m -f '{{.Dir}}' github.com/docker/go-connections)
cp -R "$docker_module" "$source_dir/.mapi-docker-connections"
chmod -R u+w "$source_dir/.mapi-docker-connections"
"$go_command" -C "$source_dir" mod edit -replace 'github.com/docker/go-connections=./.mapi-docker-connections'

# These optional native integrations are outside the Worker experiment.
python3 - "$source_dir" "$source_dir/.mapi-docker-connections" "$compact" <<'PY'
from pathlib import Path
import sys

source, docker = map(Path, sys.argv[1:3])
compact = sys.argv[3] == "1"
jaeger = source / "oryx/otelx/jaeger.go"
assert "func SetupJaeger" in jaeger.read_text()
jaeger.write_text("""// Copyright © 2023 Ory Corp
// SPDX-License-Identifier: Apache-2.0
package otelx

import (
    "errors"
    "go.opentelemetry.io/otel/trace"
)

func SetupJaeger(_ *Tracer, _ string, _ *Config) (trace.Tracer, error) {
    return nil, errors.New("Jaeger UDP is unavailable in the Worker spike")
}
""")
sockets = docker / "sockets/sockets.go"
content = sockets.read_text()
assert content.count("func configureUnixTransport(") == 1
content = content.split("func configureUnixTransport(", 1)[0]
for name in ("context", "fmt", "syscall"):
    content = content.replace(f'\t"{name}"\n', "")
content = content.replace("\n\tmaxUnixSocketPathSize = len(syscall.RawSockaddrUnix{}.Path)", "")
sockets.write_text(content + "func configureUnixTransport(*http.Transport, string, string) error { return ErrProtocolNotAvailable }\n")

if compact:
    # The Worker never performs migrations. Preserve the interface while
    # failing closed if it is called; the native migration tool is unchanged.
    migration = source / "persistence/sql/persister_migration.go"
    assert "func NewMigrationManager" in migration.read_text()
    migration.write_text('''package sql
import ("context"; "io/fs"; "errors"; "github.com/ory/pop/v6"; "github.com/ory/x/popx")
type MigrationManager struct{}
func NewMigrationManager(_ *pop.Connection, _ interface{}, _ []fs.FS, _ []popx.Migration) *MigrationManager { return &MigrationManager{} }
func (*MigrationManager) MigrationStatus(context.Context) (popx.MigrationStatuses, error) { return nil, errors.New("migrations unavailable in Worker") }
func (*MigrationManager) MigrateUp(context.Context) error { return errors.New("migrations unavailable in Worker") }
func (*MigrationManager) MigrateDown(context.Context, int) error { return errors.New("migrations unavailable in Worker") }
func (*MigrationManager) PrepareMigration(context.Context) error { return errors.New("migrations unavailable in Worker") }
''')

# A request-scoped registry gets one start attempt. The host bounds socket I/O.
registry = source / "driver/registry_sql.go"
content = registry.read_text()
changes = {
    "resilience.Retry(m.l, 5*time.Second, 5*time.Minute, c.Open)": "c.Open()",
    "m.initialPing(ctx, m.Logger(), m.basePersister)": "m.basePersister.Ping(ctx)",
}
for old, new in changes.items():
    assert content.count(old) == 1, old
    content = content.replace(old, new)
registry.write_text(content)

# Install the fence at the only token-response write boundary. Keep the
# attempt receipt on the same transaction context as Hydra's token writes.
handler = source / "oauth2/handler.go"
content = handler.read_text()
changes = {
    "\tvar accessResponse fosite.AccessResponder\n\tif err := h.r.Transaction(ctx, func(ctx context.Context) (err error) {\n\t\taccessResponse, err = h.r.OAuth2Provider().NewAccessResponse(ctx, accessRequest)":
    """	fence := phase0RefreshFence(ctx, accessRequest)
	if fence != nil {
		grantType := accessRequest.GetRequestForm().Get("grant_type")
		credential := accessRequest.GetRequestForm().Get("refresh_token")
		if grantType == "authorization_code" {
			credential = accessRequest.GetRequestForm().Get("code")
		}
		if err := phase0FenceError(fence.Begin(ctx, accessRequest.GetID(), credential, grantType)); err != nil {
			h.r.OAuth2Provider().WriteAccessError(ctx, w, accessRequest, err)
			return
		}
	}
	var accessResponse fosite.AccessResponder
	if err := h.r.Transaction(ctx, func(ctx context.Context) (err error) {
		if fence != nil {
			if err := phase0FenceError(fence.Receipt(ctx)); err != nil {
				return err
			}
		}
		accessResponse, err = h.r.OAuth2Provider().NewAccessResponse(ctx, accessRequest)
		if err == nil && fence != nil {
			err = phase0FenceError(true, fence.BeforeCommit())
		}""",
    "\th.r.OAuth2Provider().WriteAccessResponse(ctx, w, accessRequest, accessResponse)\n}":
    """	if fence != nil {
		if err := phase0FenceError(fence.Release(ctx)); err != nil {
			h.r.OAuth2Provider().WriteAccessError(ctx, w, accessRequest, err)
			return
		}
	}
	h.r.OAuth2Provider().WriteAccessResponse(ctx, w, accessRequest, accessResponse)
}""",
}
for old, new in changes.items():
    assert content.count(old) == 1, old
    content = content.replace(old, new)
handler.write_text(content)
PY

mkdir -p "$source_dir/cmd/mapi-phase0"
cp "$spike_dir/"{main,fence,code,bound-code}.go "$source_dir/cmd/mapi-phase0/"
cp "$spike_dir/routes.go.in" "$source_dir/oauth2/mapi_phase0_routes.go"
cp "$spike_dir/authorization.go.in" "$source_dir/oauth2/mapi_phase0_authorization.go"
cp "$spike_dir/consent.go.in" "$source_dir/consent/mapi_phase0_consent.go"
cp "$spike_dir/jwks.go.in" "$source_dir/jwk/mapi_phase0_jwks.go"
if [[ "$compact" == 1 ]]; then
  (cd "$source_dir"; export PATH="$go_runtime/bin:$PATH"; CGO_ENABLED=0 GOOS=js GOARCH=wasm "$MAPI_HYDRA_GARBLE" -tiny build -trimpath -mod=readonly -gcflags=all=-l \
    -ldflags="-s -w -buildid=" -o "$output/hydra-phase0.wasm" ./cmd/mapi-phase0)
else
  CGO_ENABLED=0 GOOS=js GOARCH=wasm "$go_command" -C "$source_dir" build -mod=readonly \
    -ldflags="-s -w -buildid=" -o "$output/hydra-phase0.wasm" ./cmd/mapi-phase0
fi
install -m 0644 "$go_runtime/lib/wasm/wasm_exec.js" "$output/wasm_exec.js"
cp "$spike_dir/"{runtime,worker,session-fence}.mjs "$output/"
if [[ -n "${MAPI_HYDRA_WASM_OPT:-}" ]]; then
  "$MAPI_HYDRA_WASM_OPT" --version | grep -Eq 'version 133($| )'
  optimization=-O1
  if [[ "$compact" == 1 ]]; then optimization=-Oz; fi
  "$MAPI_HYDRA_WASM_OPT" --enable-bulk-memory --enable-sign-ext --enable-nontrapping-float-to-int \
    --vacuum --remove-unused-module-elements "$optimization" \
    "$output/hydra-phase0.wasm" -o "$output/hydra-phase0.optimized.wasm"
  mv "$output/hydra-phase0.optimized.wasm" "$output/hydra-phase0.wasm"
fi
node --input-type=module -e 'import { readFileSync } from "node:fs";
const data = readFileSync(process.argv[1]);
if (!WebAssembly.validate(data)) throw new Error("invalid WASM for this JavaScript runtime");' "$output/hydra-phase0.wasm"
python3 - "$output" "$spike_dir" "$go_command" "$compact" "$pin" "${MAPI_HYDRA_GARBLE:-}" "${MAPI_HYDRA_WASM_OPT:-}" <<'PY'
import hashlib, json, pathlib, subprocess, sys
output, spike = map(pathlib.Path, sys.argv[1:3])
go, compact, pin, garble, optimizer = sys.argv[3:]
def digest(path):
    h = hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''): h.update(chunk)
    return h.hexdigest()
def version(command):
    return subprocess.check_output(command, text=True).splitlines()[0]
inputs = ['build.sh', 'main.go', 'fence.go', 'code.go', 'bound-code.go', 'routes.go.in',
          'authorization.go.in', 'consent.go.in', 'jwks.go.in', 'runtime.mjs', 'session-fence.mjs']
worker = spike.parent.parent / 'worker'
worker_inputs = ['hydra.js', 'hydra-client-recovery.js', 'hydra-client-writer.js', 'hydra-fence-key.js', 'request-body.js']
wasm = output / 'hydra-phase0.wasm'
manifest = {
    'format': 1, 'hydraCommit': pin, 'goVersion': version([go, 'version']),
    'compact': compact == '1', 'garbleVersion': version([garble, 'version']) if compact == '1' else None,
    'binaryenVersion': version([optimizer, '--version']) if optimizer else None,
    'optimizer': ('-Oz' if compact == '1' else '-O1') if optimizer else None,
    'wasmBytes': wasm.stat().st_size, 'wasmSha256': digest(wasm),
    'wasmExecSha256': digest(output / 'wasm_exec.js'),
    'inputSha256': {name: digest(spike / name) for name in inputs},
    'workerSha256': {name: digest(worker / name) for name in worker_inputs},
}
(output / 'hydra-build-manifest.json').write_text(json.dumps(manifest, indent=2, sort_keys=True) + '\n')
PY
wc -c "$output/hydra-phase0.wasm"
