# Hydra Phase 0 local reproducer

These files reproduce the pinned experimental handler and local fence checks described in [the evidence report](../../docs/hydra-phase-0-evidence.md). They include test-only control paths and are intended for disposable local data. Hosted transaction, browser, and fault-injection evidence requires a separate hosted staging setup.

Requirements are Git, Go 1.26.9, Node.js 24 or later, Python 3, lsof, Binaryen 133, Docker, and the repository's installed Node dependencies. The build script checks the upstream commit before copying its tree. `go` may download the pinned toolchain and modules.

```sh
git clone --branch v26.2.0 https://github.com/ory/hydra.git /tmp/mapi-hydra-source
MAPI_HYDRA_WASM_OPT="$(command -v wasm-opt)" \
  experiments/hydra-phase0/build.sh /tmp/mapi-hydra-source /tmp/mapi-hydra-build
node experiments/hydra-phase0/probe-fence.mjs
```

The fence probe uses local workerd and a temporary SQLite persistence directory. It covers release-first and late-commit ordering, restart, scoped retry, and duplicate acknowledgments.

For the Postgres probe, build the native Hydra binary from the same clean pin and run the fixture script. The script starts a disposable `postgres:17-alpine` container bound to loopback, applies migrations, creates a confidential client, runs the workerd probe, and removes its container and temporary credentials on exit. It selects ephemeral loopback ports for Hydra and verifies the fixture process owns the admin listener. The client and system secrets are generated for the run.

```sh
GOTOOLCHAIN=go1.26.9 go -C /tmp/mapi-hydra-source build -o /tmp/mapi-hydra-native .
experiments/hydra-phase0/probe-local-postgres.sh /tmp/mapi-hydra-native /tmp/mapi-hydra-build
```

The probe asserts discovery and synthetic client-credentials issuance over the local Hyperdrive connection. The fence and workerd probes use Miniflare 5.20261118.0-beta. Install the repository dependencies before running them.

The opt-in compact staging candidate additionally requires Garble v0.17.0 built with Go 1.26.9. Its `-tiny` mode removes runtime diagnostics and changes symbol and initialization behavior; it needs separate reflection, security, performance and incident-response qualification. Migrations remain a separate native operation and the compact Worker fails closed if asked to run them.

```sh
MAPI_HYDRA_COMPACT=1 MAPI_HYDRA_GARBLE="$(command -v garble)" \
  MAPI_HYDRA_WASM_OPT="$(command -v wasm-opt)" \
  experiments/hydra-phase0/build.sh /tmp/mapi-hydra-source /tmp/mapi-hydra-compact
MAPI_HYDRA_PREWARM_SIGNING_KEY=1 \
  experiments/hydra-phase0/probe-local-postgres.sh /tmp/mapi-hydra-native /tmp/mapi-hydra-compact
MAPI_HYDRA_BOUND_PROBE=1 MAPI_HYDRA_SKIP_BASIC_PROBE=1 MAPI_HYDRA_PREWARM_SIGNING_KEY=1 \
  experiments/hydra-phase0/probe-local-postgres.sh /tmp/mapi-hydra-native /tmp/mapi-hydra-compact
```

The first compact probe uses workerd. The second drives the path-based issuer and verified grant binding in the Node host against a new disposable Postgres container. The optional key prewarm deliberately removes first-use signing-key generation from the measurement; run without it to investigate that cold-start path. See [staging evidence](../../docs/hydra-132-staging-evidence.md) for hosted fault schedules and limits.

The bound probe applies `bound-schema.sql` and then `bound-history-index.sql`. Run the latter separately, outside a transaction, with the migration role on existing installations. It verifies an existing same-named index as well as a newly created one. The build also emits `hydra-build-manifest.json`; `scripts/build-hydra.sh` copies the Wasm, Go shim and manifest to `worker/generated`. Run `node scripts/check-hydra-upload.mjs <wrangler-config>` to validate those inputs and the uncompressed 55 MiB target. See the [operating guide](../../docs/hydra-132-operating-guide.md) for bounded old-epoch completion cleanup, diagnostics and measured limits.

For the hosted race harness, use a dedicated synthetic staging project, client and database. Build `scripts/hydra-race-observe.go` with pgx v5 from a Go module into `<fixture-dir>/inspect-race`; provide separate private fixture files for the runtime database credentials, synthetic RP client secret, app secrets and synthetic user. Temporarily set `MAPI_HYDRA_TESTING=1` on the private Hydra Worker and deploy `scripts/hydra-race-gate.js` with a private `ENGINE` service binding and a high-entropy `GATE_SECRET` Worker secret. Set `MAPI_HYDRA_RACE_GATE` to that gate's HTTPS origin and run:

```sh
MAPI_HYDRA_RACE_GATE="https://<temporary-gate>" \
  node scripts/test-hosted-hydra-races.mjs <fixture-dir>
```

The harness temporarily writes a synthetic session cookie, CSRF value and refresh token to a mode-0600 fixture file and removes it in its `finally` block. Do not use a real account, real client or shared production database. After the run, redeploy the Hydra Worker without `MAPI_HYDRA_TESTING`, delete the gate and its secret, and remove any leftover fixture if the process was killed. The test gateway is solely for fault injection; the ordinary Hydra entrypoint does not expose the controls without the explicit staging flag.
