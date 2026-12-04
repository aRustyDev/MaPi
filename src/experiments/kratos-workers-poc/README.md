# Kratos Workers proof of concept

This experiment runs stock Kratos v26.2.0 and a password-only Go/Wasm adaptation through the same browser checks. The Worker supports PostgreSQL via a Hyperdrive binding and SQLite in one Durable Object. Password comparison uses the stock Kratos comparator in a private native verifier. The Worker build disables Jsonnet, Jaeger UDP and non-password strategies.

## Reproduce locally

Prerequisites are Docker, Node.js 24 or later, Go 1.26.9, Just, the repository's npm dependencies and Playwright Chromium. The tests bind loopback ports 4433, 4434, 4455, 4456 and 18473. The build checks the upstream tag resolves to `9d7085948039ffb8960160d4979f71527b5cf4d5` and archives that commit into a temporary build directory.

From the repository root, run `npm ci`. Obtain a Kratos checkout with `git clone --branch v26.2.0 https://github.com/ory/kratos.git /tmp/kratos-v26`. From this experiment directory, run the following commands in order.

```sh
just -f .justfile control
MAPI_KRATOS_WASM_OPT=/path/to/binaryen-133/bin/wasm-opt just -f .justfile build /tmp/kratos-v26 /tmp/kratos-worker-build
just -f .justfile check-size /tmp/kratos-worker-build
just -f .justfile test-local /tmp/kratos-worker-build
just -f .justfile test-sqlite /tmp/kratos-worker-build
```

The tests create a uniquely named Docker Compose project and synthetic credentials, then remove the project and its database. The SQLite test exports schema and rows from a database migrated and seeded by stock Kratos. The PostgreSQL Worker uses Miniflare's local Hyperdrive binding and the SQLite Worker uses a local workerd Durable Object. Both use a local native verifier process. The named admin and fault-control entry points in the test caller are available only in this local fixture. The Wrangler configs set `KRATOS_FIXTURE` to `false`.

The Worker checks cover invalid passwords, missing CSRF, flow expiry, successful login, logout and immediate admin revocation with two browser contexts and storage readback. A private fixture injects an error at device creation after session insertion and checks rollback and a successful retry. The tests stop the verifier and check that a new login fails while existing sessions can still be read and revoked. The SQLite test restarts the Durable Object and checks both session states again. The stock and Worker fixtures set a 30-second login flow lifetime, and the expiry case waits until the flow's reported expiration.

Run `just -f .justfile test-email-flows /tmp/kratos-worker-build` to exercise the opt-in PostgreSQL browser code profile. A disposable stock-migrated database acts as the synthetic mailbox. The test reads its queued codes without sending email and disables the password breach lookup only in the fixture. The profile uses the private native service for stock Argon2 generation and compares the stored parameters with a stock-generated password. Recovery sessions can change the password through the settings flow, and application WhoAmI accepts a session with a completed password authentication. The packaging command leaves the code profile disabled pending scoped browser and courier integration.

## Local PostgreSQL outage check

From the repository root, with Docker, lsof, Node dependencies and a local stock v26.2.0 binary, use the optimized build produced above:

```sh
KRATOS_WORKER_BUILD=/absolute/path/to/kratos-worker-build MAPI_KRATOS_BINARY=/absolute/path/to/kratos node src/workers/kratos/origin-outage.test.mjs
```

This creates two uniquely named disposable PostgreSQL containers with fixed loopback ports and separate synthetic databases. The focused local caller uses the real browser adapter and session authority with the optimized Worker and local Hyperdrive; its identity admission is a fixture stub. It stops only its first container, verifies typed closed session and password outcomes, no new session, and an active neighbor, then restores the same port, verifies a direct PostgreSQL query and both sessions, and deletes its containers. The emitted result includes the Wasm digest. This local fixture is not evidence about hosted Hyperdrive, production routing, or an actual hosted origin outage.

## Compare the stock versions

The [contract ledger](fixtures/browser-contract.json) records both digest-pinned stock images, source commits and normalized outcomes from the same password-only browser client. Browser initialization redirected to `/login`, HTML submit redirected to `/welcome`, and JSON submit created an active session on both versions. Native initialization ran in a fresh cookie jar. The ledger retains cookie names and attributes, with a stable name for the CSRF cookie.

From this experiment directory, replay either stock version and compare the `KRATOS_CONTRACT` line with its ledger entry.

```sh
for version in v1.3.1 v26.2.0; do
  image=$(node -p "require('./fixtures/browser-contract.json').stock[process.argv[1]].image" "$version")
  KRATOS_STOCK_IMAGE="$image" KRATOS_RECORD_CONTRACT=1 just -f .justfile control
done
```

The local Hyperdrive and SQLite DO captures matched each other. The Worker adds the `Secure` cookie attribute and its browser-only route list returns 404 for native initialization. Set `KRATOS_RECORD_CONTRACT=1` on the local Worker recipes to replay the capture. See the hosted report below for the separately recorded hosted assertions and build versions.

## Hosted status

The build moves the Go Wasm's active constant-offset data segments into a gzip-compressed text module. The Worker caches the compressed bytes and restores the image in bounded chunks directly into each instance's linear memory before invoking Go. This reduces retained JavaScript memory and adds decompression work per invocation. The build verifies the streamed restoration byte for byte against the original Wasm and records hashes in `memory-manifest.json`. The size check runs Wrangler dry runs for both configs and counts every upload module against the 55 MiB gate. Measure hosted latency and isolate memory before accepting the workload.

The copied Wrangler configs are packaging templates with a placeholder Hyperdrive ID and placeholder URLs. Hosted fixtures are isolated and gated. The original uncompressed-memory artifact exceeded MaPi's package gate; the packed artifact passes it.

`just -f .justfile hosted-sqlite /tmp/kratos-worker-build` deploys a uniquely named gated fixture to the Woven account and prints a private temporary fixture directory. Run `just -f .justfile test-hosted-sqlite <fixture-directory>` once to initialize and test that object. The directory contains secrets and must remain private. For a fresh PostgreSQL run, create and run a dedicated Cloudflare Tunnel, then use `just -f .justfile test-hosted-postgres <fixture-directory> <tunnel-id>`. The PostgreSQL run creates an isolated TLS-enabled local origin, VPC service, cache-disabled Hyperdrive and staged Worker. It records created resource IDs in the private fixture directory. Remove those temporary resources after the run.

See the [checkpoint report](../../../docs/src/reports/kratos-workers-poc.md) for results and remaining work.

## Host-to-Go cancellation probe

The isolated Node/js-wasm probe checks whether an `AbortSignal` can cancel a Go context while a controlled host operation is pending. It also checks already-aborted input, listener cleanup and normal completion. It is not the Kratos request path and does not establish pre-commit rollback or SQLite interruption. With Go 1.26.9 and Node 24 or later, from this directory:

```sh
mkdir -p /tmp/kratos-cancellation-probe
cp "$(GOTOOLCHAIN=go1.26.9 go env GOROOT)/lib/wasm/wasm_exec.js" /tmp/kratos-cancellation-probe/wasm_exec.js
just -f .justfile cancellation-probe /tmp/kratos-cancellation-probe
```

Expected output ends with `PASS pending cancellation, already-aborted input, listener cleanup and successful operation`. See the [probe observation](../../../docs/src/reports/kratos-workers-poc.md#host-to-go-cancellation-probe) for the tested environment and remaining gaps.
