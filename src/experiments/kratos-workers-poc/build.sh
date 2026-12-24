#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 2 ]]; then
  echo "usage: bash build.sh <pinned Kratos checkout> <output directory>" >&2
  exit 2
fi

experiment=$(cd "$(dirname "$0")" && pwd -P)
upstream=$(cd "$1" && pwd -P)
mkdir -p "$2"
output=$(cd "$2" && pwd -P)
pin=9d7085948039ffb8960160d4979f71527b5cf4d5
test "$(git -C "$upstream" rev-parse 'v26.2.0^{commit}')" = "$pin"
scratch=$(mktemp -d "${TMPDIR:-/tmp}/kratos-wasm.XXXXXXXX")
trap 'rm -rf -- "$scratch"' EXIT
mkdir -p "$scratch/source"
# macOS tar can close a pipe after the end markers, before git writes its padding.
git -C "$upstream" archive --output="$scratch/source.tar" "$pin"
tar -xf "$scratch/source.tar" -C "$scratch/source"
source_dir="$scratch/source"
go_root=$(GOTOOLCHAIN=go1.26.9 go env GOROOT)
go_command="$go_root/bin/go"
export GOTOOLCHAIN=local
export GOCACHE="${MAPI_KRATOS_GO_CACHE:-$output/go-cache}"
"$go_command" -C "$source_dir" mod download github.com/docker/go-connections
docker_module=$("$go_command" -C "$source_dir" list -mod=readonly -m -f '{{.Dir}}' github.com/docker/go-connections)
cp -R "$docker_module" "$scratch/docker-connections"
chmod -R u+w "$scratch/docker-connections"
"$go_command" -C "$source_dir" mod edit -replace "github.com/docker/go-connections=../docker-connections"
python3 - "$source_dir" "$scratch/docker-connections" "$experiment" <<'PY'
from pathlib import Path
import sys

source, docker, experiment = map(Path, sys.argv[1:])
# The password-only profile never serves passkey metadata. Do not embed the
# upstream authenticator artwork in this restricted Worker artifact.
for name in ('aaguids.json', 'passkey-aaguids.json'):
    resource = source / 'x/webauthnx/aaguid' / name
    assert resource.stat().st_size > 1000
    resource.write_text('{}')
jaeger = source / 'oryx/otelx/jaeger.go'
assert 'func SetupJaeger' in jaeger.read_text()
jaeger.write_text('''package otelx
import ("errors"; "go.opentelemetry.io/otel/trace")
func SetupJaeger(_ *Tracer, _ string, _ *Config) (trace.Tracer, error) {
    return nil, errors.New("Jaeger UDP is unavailable in the Worker")
}
''')
limiter = source / 'oryx/jsonnetsecure/limit_unix.go'
assert 'func SetVirtualMemoryLimit' in limiter.read_text()
limiter.write_text('''package jsonnetsecure
import "errors"
func SetVirtualMemoryLimit(uint64) error { return errors.New("Jsonnet subprocesses are unavailable in the Worker") }
''')
sockets = docker / 'sockets/sockets.go'
content = sockets.read_text()
assert content.count('func configureUnixTransport(') == 1
content = content.split('func configureUnixTransport(', 1)[0]
for name in ('context', 'fmt', 'syscall'):
    content = content.replace(f'\t"{name}"\n', '')
content = content.replace('\n\tmaxUnixSocketPathSize = len(syscall.RawSockaddrUnix{}.Path)', '')
sockets.write_text(content + 'func configureUnixTransport(*http.Transport, string, string) error { return ErrProtocolNotAvailable }\n')
registry = source / 'driver/registry_default.go'
content = registry.read_text()
assert content.count('bc.MaxElapsedTime = time.Minute * 5') == 1
registry.write_text(content.replace('bc.MaxElapsedTime = time.Minute * 5', 'bc.MaxElapsedTime = time.Second'))
content = registry.read_text()
original_jsonnet = '''func (m *RegistryDefault) JsonnetVM(ctx context.Context) (jsonnetsecure.VM, error) {
\treturn m.jsonnetVMProvider.Get(func() jsonnetsecure.VMProvider {
\t\treturn &jsonnetsecure.DefaultProvider{Subcommand: "jsonnet", Pool: m.jsonnetPool}
\t}).JsonnetVM(ctx)
}'''
assert content.count(original_jsonnet) == 1
content = content.replace(original_jsonnet, '''func (m *RegistryDefault) JsonnetVM(ctx context.Context) (jsonnetsecure.VM, error) {
\treturn nil, errors.New("Jsonnet is unavailable in the password-only Worker")
}''')
for strategy in ('oidc', 'link', 'totp', 'passkey', 'webauthn', 'lookup', 'idfirst'):
    line = f'\t\t\t\t{strategy}.NewStrategy(m),\n'
    assert content.count(line) == 1, strategy
    content = content.replace(line, '')
for strategy in ('oidc', 'totp', 'passkey', 'webauthn', 'lookup', 'idfirst'):
    line = f'\t"github.com/ory/kratos/selfservice/strategy/{strategy}"\n'
    assert content.count(line) == 1, strategy
    content = content.replace(line, '')
registry.write_text(content)
login = source / 'selfservice/strategy/password/login.go'
content = login.read_text()
assert content.count('hash.Compare(ctx, []byte(p.Password), []byte(o.HashedPassword))') == 1
assert content.count('\t"github.com/ory/kratos/hash"\n') == 1
content = content.replace('\t"github.com/ory/kratos/hash"\n', '')
login.write_text(content.replace('hash.Compare(ctx, []byte(p.Password), []byte(o.HashedPassword))', 'mapiCompare(ctx, []byte(p.Password), []byte(o.HashedPassword))'))
(source / 'selfservice/strategy/password/mapi_compare.go').write_text((experiment / 'password_compare.go.in').read_text())
settings = source / 'selfservice/strategy/password/settings.go'
content = settings.read_text()
generate = 's.d.Hasher(ctx).Generate(ctx, []byte(p.Password))'
assert content.count(generate) == 1
settings.write_text(content.replace(generate, 'mapiGenerate(ctx, []byte(p.Password))'))
one_time_code = source / 'persistence/sql/persister_code.go'
content = one_time_code.read_text()
consume = 'return tx.RawQuery(fmt.Sprintf("UPDATE %s SET used_at = ? WHERE id = ? AND nid = ?", target.TableName(ctx)), time.Now().UTC(), target.GetID(), nid).Exec()'
assert content.count(consume) == 1
one_time_code.write_text(content.replace(consume, '''now := time.Now().UTC()
\t\tclaimed, err := tx.RawQuery(fmt.Sprintf("UPDATE %s SET used_at = ? WHERE id = ? AND nid = ? AND used_at IS NULL AND expires_at > ?", target.TableName(ctx)), now, target.GetID(), nid, now).ExecWithCount()
\t\tif err != nil { return err }
\t\tif claimed != 1 { return errors.WithStack(code.ErrCodeNotFound) }
\t\treturn nil'''))
device = source / 'persistence/sql/devices/persister_devices.go'
content = device.read_text()
anchor = 'func (p *DevicePersister) CreateDevice(ctx context.Context, d *session.Device) error {\n'
assert content.count(anchor) == 1
device.write_text(content.replace(anchor, anchor + '\tif err := mapiDeviceFailure(ctx); err != nil { return err }\n'))
(source / 'persistence/sql/devices/mapi_fault.go').write_text((experiment / 'device_fault.go.in').read_text())
transaction = source / 'oryx/popx/transaction.go'
content = transaction.read_text()
anchor = '\tif connection.Dialect.Name() == "cockroach" {'
assert content.count(anchor) == 1
content = content.replace(anchor, '''\tif connection.Dialect.Name() == "sqlite3" {
\t\treturn mapiSQLiteTransaction(ctx, connection, callback)
\t}
''' + anchor)
transaction.write_text(content)
(source / 'oryx/popx/mapi_transaction.go').write_text((experiment / 'sqlite_transaction.go.in').read_text())
bridge = source / 'internal/mapi/cloudflarewasm'
bridge.mkdir(parents=True)
existing = (experiment / '../../../upstream/overlay/apps/api/internal/cloudflarewasm').resolve()
driver = (existing / 'driver_wasip1.go').read_text()
assert 'Columns []string' in driver and '&rows{columns: result.Columns, data: result.Rows}' in driver
driver = driver.replace('Columns []string', 'Types []string `json:"types"`\n\tColumns []string')
driver = driver.replace('&rows{columns: result.Columns, data: result.Rows}', '&rows{columns: result.Columns, types: result.Types, data: result.Rows}')
(bridge / 'driver.go').write_text(driver)
rows = (existing / 'rows.go').read_text()
assert '\tcolumns []string\n' in rows and '\tcopy(dest, decodedRow)' in rows
rows = rows.replace('\t"strconv"\n', '\t"strconv"\n\t"time"\n')
rows = rows.replace('\tcolumns []string\n', '\tcolumns []string\n\ttypes []string\n')
rows = rows.replace('\tcopy(dest, decodedRow)', '''\tfor i, value := range decodedRow {
\t\tif i >= len(r.types) || r.types[i] != "datetime" || value == nil { continue }
\t\ttext, ok := value.(string)
\t\tif !ok { return errors.New("invalid SQLite datetime value") }
\t\tvar parsed time.Time
\t\tvar err error
\t\tfor _, layout := range []string{time.RFC3339Nano, "2006-01-02 15:04:05.999999999-07:00", "2006-01-02 15:04:05.999999999", "2006-01-02"} {
\t\t\tparsed, err = time.Parse(layout, text)
\t\t\tif err == nil { break }
\t\t}
\t\tif err != nil { return errors.New("invalid SQLite datetime format") }
\t\tdecodedRow[i] = parsed
\t}
\tcopy(dest, decodedRow)''')
(bridge / 'rows.go').write_text(rows)
(bridge / 'bridge.go').write_text((experiment / 'sqlite_bridge.go.in').read_text())

# Reuse the previously qualified Worker socket transport. It is included in
# the generated source so its deadlines and cleanup match the Hydra spike.
hydra = (experiment / '../../../experiments/hydra-phase0/main.go').resolve().read_text()
transport = hydra[hydra.index('type socketAddr string'):]
target = source / 'cmd/mapi-kratos'
target.mkdir()
(target / 'transport.go').write_text('''//go:build js && wasm
package main
import ("bytes"; "errors"; "io"; "net"; "sync"; "syscall/js"; "time")
''' + transport)
(target / 'main.go').write_text((experiment / 'main.go').read_text())
verifier = source / 'cmd/mapi-verifier'
verifier.mkdir()
(verifier / 'main.go').write_text((experiment / 'verifier.go.in').read_text())
PY

python3 "$experiment/session-fence.py" "$source_dir"
CGO_ENABLED=0 GOOS=js GOARCH=wasm "$go_command" -C "$source_dir" build -trimpath -mod=readonly -ldflags="-s -w -buildid=" -o "$output/kratos.wasm" ./cmd/mapi-kratos
cp "$output/kratos.wasm" "$output/kratos.raw.wasm"
if [[ -n "${MAPI_KRATOS_WASM_OPT:-}" ]]; then
  "$MAPI_KRATOS_WASM_OPT" --version | grep -Eq 'version 133([ (]|$)'
  "$MAPI_KRATOS_WASM_OPT" --enable-bulk-memory --enable-sign-ext --enable-nontrapping-float-to-int \
    --vacuum --remove-unused-module-elements -Oz "$output/kratos.wasm" -o "$output/kratos.optimized.wasm"
  mv "$output/kratos.optimized.wasm" "$output/kratos.wasm"
fi
cp "$output/kratos.wasm" "$output/kratos.unpacked.wasm"
python3 "$experiment/pack-memory.py" "$output/kratos.wasm" "$output/kratos.packed.wasm" "$output/kratos.memory.txt" "$output/memory-manifest.json"
node "$experiment/verify-memory.mjs" "$output/kratos.wasm" "$output/kratos.packed.wasm" "$output/kratos.memory.txt"
mv "$output/kratos.packed.wasm" "$output/kratos.wasm"
CGO_ENABLED=0 "$go_command" -C "$source_dir" build -trimpath -mod=readonly -ldflags="-s -w -buildid=" -o "$output/kratos-verifier" ./cmd/mapi-verifier
CGO_ENABLED=0 GOOS=linux GOARCH=amd64 "$go_command" -C "$source_dir" build -trimpath -mod=readonly -ldflags="-s -w -buildid=" -o "$output/kratos-verifier-linux" ./cmd/mapi-verifier
install -m 0644 "$go_root/lib/wasm/wasm_exec.js" "$output/wasm_exec.js"
cp "$experiment/worker.mjs" "$experiment/runtime.mjs" "$experiment/../../workers/kratos/telemetry.mjs" "$output/"
cp "$experiment/identity.schema.json" "$output/identity.schema.txt"
cp "$experiment/../../../worker/sql.js" "$output/sql.js"
cp "$experiment/verifier-worker.mjs" "$experiment/verifier-queue.mjs" "$experiment/Dockerfile.verifier" "$output/"
cp "$experiment/"wrangler.*.jsonc "$output/"
node --input-type=module -e 'import { readFileSync } from "node:fs"; if (!WebAssembly.validate(readFileSync(process.argv[1]))) throw new Error("invalid Wasm")' "$output/kratos.wasm"
wc -c "$output/kratos.wasm"
