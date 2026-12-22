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

## Local restore profile

Use the optimized build above. From this experiment directory, run
`node --expose-gc profile-restoration.mjs /tmp/kratos-worker-build 64 1`.
The last two arguments select the base64 slice in KiB (64, 128 or 256)
and simultaneous guests (1, 2 or 3). Compare sizes on the same host in
fresh processes, then reverse the order. Each run emits six JSON lines.
Separate the first cold batch from the five warm batches. Compare median
warm batch CPU and elapsed time, peak process RSS and retained buffers.

The probe changes the decode increment in a temporary module. Each batch
must restore the pinned bytes, leave the rest zero, keep guest buffers
distinct and drain the request map. It stops before Go main and never
opens a database. Node process measurements cannot establish hosted isolate
capacity. The serving runtime keeps the 64 KiB increment.

## Hosted status

The build moves the Go Wasm's active constant-offset data segments into a gzip-compressed text module. The Worker streams the decoded image into each new guest before invoking Go. The build verifies the restored memory byte for byte against the original Wasm and records hashes in `memory-manifest.json`. The size check runs Wrangler dry runs for both configs and counts every upload module against the 55 MiB gate. Per-guest decompression, concurrency and peak isolate memory require further qualification.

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

## Isolated hosted outage preparation

`src/workers/kratos/qualification-origin-outage.mjs` provides the
`originUnavailable` callback expected by `qualification-load.mjs`. It has no
cloud provisioning or default credentials. The checked-in
`outage-postgres.compose.yaml` describes a separate, disposable PostgreSQL
origin; it must not point to either existing Neon database, role, tunnel,
Hyperdrive configuration, or data volume. This is preparation only: no hosted
origin outage has been qualified. The outage engine must use the reviewed
candidate build, but a separately bound disposable-origin Worker is a distinct
deployment; independent review must decide whether its evidence satisfies the
exact-candidate requirement for #227.

For a separately reviewed run, generate a random 24-character lowercase hex
run ID, an unused local loopback port, and a private owner-only directory. In
that directory prepare a password file and a private CA plus PostgreSQL server
certificate and key for exactly `db-<run>.outage.invalid`. Ensure the
PostgreSQL container's server process owns or can read the key under
PostgreSQL's restrictive key-permission rules. Keep the password, key,
manifest and private bindings out of logs and source control. Set
`MAPI_OUTAGE_RUN`, `MAPI_OUTAGE_PORT` and `MAPI_OUTAGE_DIR` to these reviewed
values, and use a unique Compose project name derived from the same run ID
with the explicit compose file. Apply the stock migrations and synthetic
fixture to this origin using distinct fixture-only roles. Pin its full Docker
container ID, loopback port, dedicated local Docker Unix socket and run label;
the controller refuses a different image, ID, label, name or published port.
The private tunnel's resolver must resolve the pinned hostname to this same
loopback endpoint and the certificate SAN must match it.
The Compose entrypoint copies the mounted key into the container, assigns it
to the PostgreSQL user and sets mode 0600 before starting the server. The
disposable `outage-postgres-tls.test.mjs` verifies a successful TLS connection
with the pinned hostname and rejection of a different hostname. It does not
test a Cloudflare Tunnel. Hostname-based VPC services use the tunnel's resolver
or an explicitly configured private resolver; `.invalid` does not resolve by
itself. Supply a dedicated resolver reachable from that tunnel which maps the
exact generated hostname to the reviewed origin address, and verify the actual
mapping before provisioning. See [Workers VPC resolver configuration](https://developers.cloudflare.com/workers-vpc/configuration/vpc-services/terraform/#hostname-based-configuration).

For offline packaging, prepare an owner-only JSON pin independently from the
reviewed staging package. It must contain `confirmation` equal to
`disposable-kratos-fault-engine-227`, the same `run`, `account`, a distinct
fault `hyperdrive`, the two ordered `protectedHyperdrives`, the reviewed
`verifier` Worker name, the SHA-256 of the source `engine.json` in
`engineConfigSha256`, and an `artifacts` object with SHA-256 values for each of
`worker.mjs`, `runtime.mjs`, `telemetry.mjs`, `sql.js`, `wasm_exec.js`,
`kratos.wasm`, `kratos.memory.txt` and `identity.schema.txt`. Obtain the
digests from the independently reviewed artifact evidence; deriving them from
an unreviewed directory does not establish provenance. All IDs and hashes must
be lowercase. No credentials belong in this pin.

```sh
node src/workers/kratos/prepare-fault-engine.mjs /absolute/reviewed/staging-package /absolute/new/private-output /absolute/private/fault-pin.json
```

The generator rejects drift, public routes, a protected Hyperdrive ID and an
existing output directory. It copies the exact verified engine modules and
preserves the reviewed engine config except for its unique fault Worker name
and isolated Hyperdrive binding. It emits a route-free `engine.json`, a
loopback-only local `local.json` with a remote binding to that engine, and
`fault-manifest.json` with output digests. It does not deploy anything or
verify the remote Hyperdrive's TLS/cache settings. Inspect and dry-run both
configs and independently read back the fault resource before any separately
authorized hosted run. The local adapter uses `127.0.0.1:18882`, rewrites
only its own Origin to `https://localhost:18478`, uses the existing synthetic
`fixture@example.invalid` admission, and exposes the private flow/session
fixture; it is not the production browser or independent isolation proof.
Its remote binding requires a separately authorized `wrangler dev` invocation
with the generated `local.json` and explicit loopback IP and port. The secret
for the copied engine must be supplied through the existing private workflow,
not through the package or pin.

Run the local packaging, adapter and TLS checks from the repository root:

```sh
node --test src/workers/kratos/prepare-fault-engine.test.mjs
node src/workers/kratos/fault-engine-local.test.mjs
node src/workers/kratos/outage-postgres-tls.test.mjs
```

Provision and independently read back a dedicated tunnel and VPC service with
`type=tcp`, the pinned hostname and port, `app_protocol=postgresql`, the
uploaded private CA and `cert_verification_mode=verify_full`; use a separate
cache-disabled Hyperdrive bound only to the fixture runtime role. See
[Cloudflare's VPC custom CA configuration](https://developers.cloudflare.com/workers-vpc/configuration/vpc-services/#custom-ca-and-client-certificates).
The older `hosted-postgres.mjs` PoC disables certificate verification and
must not be used as the TLS-qualified setup for this check. Prepare a separate
route-free Worker binding to this exact origin and a separate unmodified
neighbor. Confirm their deployment versions, bindings, database destinations,
CA, TLS hostname and cache settings before and after the exercise. Keep both
runtime Hyperdrive IDs distinct and do not replace the healthy pilot lanes.

Construct the callback with a reviewed `pin` containing the explicit
`disposable-kratos-origin-outage-227` confirmation, full container ID,
`containerName`, `run`, `dockerSocket`, `port`, `hostname`, `tunnel`,
`vpcService`, `ca`, `hyperdrive`, `neighborHyperdrive`, `engineVersionDigest`
and `neighborVersionDigest`. Provide the controller from
`createDisposablePostgresController(pin)`, a read-only `verifyPin` that checks
all the reviewed local and Cloudflare bindings, `session(lane, signal)`,
`preparePassword(signal)`, `password(pending, signal)`,
`sessionCount(signal)` and `waitReady(pin, signal)`. These private adapters
must honor abort and settle their operations; `password` must return typed
`unavailable` and `sessionIssued:false` only when no handoff or session was
issued. They must never expose cookies, credentials or raw SQL rows. Supply
this callback as `originUnavailable` to `createQualificationFixture`.

The callback checks both sessions live, prepares the target password flow,
records its session count, stops only the guarded container, and requires a
typed closed session and password plus a live neighbor. It attempts to
restart the same container after a stop is dispatched, even if its result is
uncertain or the caller cancels. A rejected preflight does not restart an
already-stopped origin. It
then rechecks the binding, both sessions and the original session count. Any
ambiguous stop, cleanup, readback, count, or probe result fails the callback;
reconcile the private fixture before retrying. Afterward, remove only the
recorded disposable resources and fixture data through their reviewed cleanup
procedure; never mutate the existing staging databases or shared tunnel. The
local tests cover orchestration and controller guards; hosted TLS, origin
isolation and fault recovery remain unproven until the separate hosted run.
The existing `origin-outage.test.mjs` also exercises this callback and its
guarded controller with two disposable local stock PostgreSQL origins and the
real local Kratos Worker. Its Cloudflare pin verifier is a stub, and those
local origins do not establish the hosted TLS or tunnel properties.

## Local Go entry and request cleanup

With the same packed build, run `node profile-execution.mjs BUILD 1` in
this directory. Repeat in fresh processes with 2 and 3. Use Node 26 with
`node:sqlite`. The runtime keeps its original 64 KiB slices. Each measured guest
reads a private in-memory network catalog and runs the unauthenticated
`/sessions/whoami` path through Go main. Require one or more verified
catalog reads and HTTP 401. The last batch starts an extra request,
aborts it during startup and checks that all neighbors finish and the host
request map drains. CPU is per batch. Peak RSS is the process high-water
mark through that batch.

After the timed batches, two additional pairs exercise cancellation while a
synthetic PostgreSQL socket opens and while its first read is pending. Each
interrupted guest must close its socket exactly once during abort and release
the abort listeners. Its SQLite neighbor must complete normally. The request
map must drain after each pair. These probes do not connect to a database.
Cancellation during SQL execution, password checks, session writes and hosted
isolate accounting remain separate checks.

The extra `sqlAbort` pair uses the real packed guest and an in-memory
SQLite view. A scalar callback aborts the request from inside the catalog
SELECT. Require one callback, no remaining listeners or request entries,
and a healthy 401 from the other guest. Require HTTP 499 from the interrupted guest
after one catalog read. An abort signal can reach the host while synchronous SQLite
continues. This test does not attest a database interrupt or PostgreSQL
cancellation.

### SQLite request cancellation and commit boundary

From this directory, run `node --test sqlite-interrupt.test.mjs sqlite-abort-capability.test.mjs workerd-sqlite-rollback.test.mjs`.
The SQLite profile enables `enable_abortsignal_rpc` so the Engine can pass the
caller signal into the Durable Object. The RPC control waits until the test
guest is running, aborts the caller and verifies that the transaction cannot
start. The late-abort control cancels after both writes and returns success
from the test callback. Neither row may commit.

Run `just -f .justfile test-sqlite /path/to/local-build` on a fresh build
to exercise the packed guest with the native verifier and browser. The
fixture-only cancellation hook must reach Go between session insertion and
device insertion, leave both counts unchanged and preserve a neighbor.
A fresh login adds one session and one device, and its identity survives
an object restart. Keep the separate PostgreSQL control with `test-local`.
These checks cover transaction boundaries. A synchronous SQLite instruction
can still finish before the signal is delivered.

### Packed login at the last write

Run the same local browser commands with the updated host files. The SQLite
probe uses a local binding and synthetic request to cancel synchronously
after the packed guest has inserted both rows. It checks the private
credential snapshot inside the object, returns only booleans and verifies
the session and device counts from the browser harness.

On PostgreSQL a synthetic AFTER INSERT trigger waits for a separate local
connection. The test confirms an uncommitted session and device, stops
Chromium navigation and explicitly aborts the caller binding. Both Workers
must acknowledge the signal before the harness releases its barrier. Check
the logged row deltas, neighboring session, credential, retry and restart.
The explicit bridge is a fixture. To test native disconnect propagation,
run `KRATOS_NATIVE_DISCONNECT=true just -f .justfile test-local /path/to/local-build`.
This control disables the bridge. Missing acknowledgments or any persisted
writes fail the control. Always use an isolated database. The probe has no
hosted mode.

### Local SQLite cancellation and read limits

Run `node --test sqlite-interrupt.test.mjs sqlite-abort-capability.test.mjs workerd-sqlite-rollback.test.mjs` here with the repository dependencies installed. The SQLite host checks cancellation while decoding each SELECT row. The synthetic fixture caps a result at 1,024 rows to exercise bounded decoding and rollback. Row 1,025 rejects the entire read and fences the transaction even if the guest reports success. The limit applies only to the local fixture. A materialized SQLite query can still do work before yielding its first row. Keep native interruption and the mixed 0010 hosted preflight open.

### Loopback HTTP disconnect comparison

Run both local recipes with `KRATOS_SOCKET_BRIDGE=true` and the same packed
guest as the direct-listener control. The loopback listener monitors the
browser socket. Each POST gets an opaque one-use wait handle stripped before
forwarding to the private engine. Neither the driver nor the browser supplies
an abort signal. Run `node --test disconnect-bridge.test.mjs` to verify
isolation across concurrent requests, duplicate watchers and stale handles.

Compare PostgreSQL at the held device insert and SQLite while the password
comparison is awaiting its reply. The SQLite synchronous guard retains its
separate injection test. Keep the direct workerd result separate and require
real ingress proof before using this result for a hosted cancellation gate.

### Separate request disconnects from an explicit abort

Run `node native-disconnect.mjs` here with the locked dependencies. This
diagnostic starts private loopback listeners. The client waits for the
Worker to consume the body and closes its socket before the handler
returns. Check ordinary close and TCP reset separately, with and without
signal passthrough. The explicit control aborts a joined signal. A missed
native abort exits nonzero even when the explicit control passes.

For the direct Chromium comparison, set both `KRATOS_NATIVE_DISCONNECT=true`
and `KRATOS_NATIVE_PROBE=true` on the local `test-local` and `test-sqlite`
recipes above. The probe pins request signals and holds only the observer
for up to six seconds. No driver abort or socket bridge is attached. A
missing acknowledgment at the PostgreSQL device barrier or during SQLite
comparison fails the test. A private verifier interruption cannot prove
preemption inside a synchronous SQLite statement.

### Isolated cancellation matrix

The [Wave 1I report](../../../docs/src/reports/kratos-workers-poc.md#wave-1i-browser-cancellation) separates the unchanged listener, HTTP/2 stream cancellation, PostgreSQL publication fence and SQLite intent staging. Use the locked dependencies and **rebuild** the packed guest as above. Use an empty local environment with Docker, Playwright and OpenSSL 3 available, no hosted settings or credentials, and the five fixture ports free. Run serially from this directory. Set `BUILD` to the absolute path of that build.

```sh
node --test cancellation-verdict.test.mjs cancellation-ingress.test.mjs
just -f .justfile test-cancellation "$BUILD" h2-fenced
just -f .justfile test-cancellation "$BUILD" h2-staged
just -f .justfile test-cancellation "$BUILD" h2-sqlite
just -f .justfile test-cancellation "$BUILD" h2-postgres
```

Run each command separately. Repeat each profile with `direct-` in place of `h2-`. The direct profiles and the unfenced PostgreSQL COMMIT control are expected to expose failures. The Node runner returns 1 on failure or 2 for unresolved ordering alone. Inspect each `kratos.local.matrix`, `restart`, `recovery` and `revocation` record even on nonzero exit. A committed control describes persistence after a late navigation stop. Check its propagation flag separately.

Only the HTTP/2 arm generates an ephemeral TLS certificate. Chromium trusts its key for one launch. The proxy rejects HTTP/1 login, opens a separate upstream connection per request and resets only the canceled login stream's upstream. The driver only stops Chromium navigation and holds or releases the named checkpoint. There is no cancellation endpoint. The optional PostgreSQL binding and its tables and triggers belong exclusively to the disposable Compose database. SQLite staging only supports one new session with one device. Never aim these recipes at a shared fixture.

### Comparing clean builds

Build twice with the same pinned inputs into separate output directories, then
run `just -f .justfile compare-builds <first> <second>`. The comparison fails
if an artifact is missing or differs. It covers the raw Go Wasm, optimized
unpacked Wasm, packed Wasm, encoded memory and manifest, and both verifier
binaries. Keep both builds and the comparison output as evidence. Go's
`-trimpath` removes transient build paths; it does not establish equivalence
with earlier builds or replace independent verification of the inputs.
