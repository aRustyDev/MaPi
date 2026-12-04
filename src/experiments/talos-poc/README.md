# Talos Go/Wasm local experiment

The hypothesis is that the Talos v26.2.0 OSS issued-key handlers can run in a Go WASI reactor using one SQLite-backed Durable Object per synthetic project and preserve direct verification after rotation and revocation. The Worker runs only with local test credentials and exposes the selected issued-key lifecycle and inventory operations.

Prerequisites are Node 24+, repository dependencies from `npm ci`, Go 1.26.9, `just`, and network access for the pinned Talos source and uncached Go modules. The source checkout defaults to `.mapi/talos-upstream`. To reuse a local checkout with the pinned commit, set `TALOS_SOURCE` to its absolute path. The build copies that commit into isolated generated directories in `.mapi/talos-poc`.

From the repository root run:

```sh
just -f src/experiments/talos-poc/.justfile verify
```

The test starts two upstream OSS servers and one local workerd instance on loopback. It generates short-lived synthetic secrets and removes their temporary files afterward. A successful run prints two generated SDK passes followed by the native and Worker lifecycle pass. To build alone, use the `build` recipe. For an already installed Go 1.26.9 binary, set `TALOS_GO_TOOLCHAIN=local` and place that binary first on `PATH`.

The comparison exercises issue, idempotent issue retry, verification, rotation, immediate revoke denial, cross-project isolation, an injected rotation failure and persistence across a workerd restart. [Results and gaps](../../../docs/src/reports/talos-local-poc.md)

## Single-use transport-loss fixture

`transport-loss.mjs` exports `armTransportLoss({target, expectedStatus})` for a local Node test driver. The target must be an exact numeric 127.0.0.1 HTTP URL without query or fragment and the expected status must be a success. The returned `{url, gate, outcome, close}` is private to the driver. Send one POST to `url` with `x-loss-gate: gate` and the original request body and authentication headers; the proxy forwards an allowlist of authentication and content headers to the exact target. It accepts one matching authenticated request, consumes the upstream response, and destroys the downstream socket without sending response headers only when the status matches. `outcome` contains only fixed state and status; it never returns the response body, credential or headers. Unexpected status returns 502 and is not evidence of a successful commit. Close the proxy in a `finally` block. Keep the gate and credential values out of logs.

The caller must select an endpoint whose successful response is known to follow durable commit; the proxy itself cannot prove commit or durability. A response lost after receipt at this loopback proxy demonstrates client transport loss at that boundary, not cancellation before server commit or every network failure. It can target a reviewed local-only relay backed by a remote private service during a separately authorized hosted run; it must never listen publicly or be deployed. Test only disposable scoped fixtures and clean up keys. This fixture does not authorize lifecycle calls or resolve #195's policy and hosted qualification gates.

Run the synthetic real-socket checks with `node --test src/experiments/talos-poc/transport-loss.test.mjs`. They verify that the downstream receives no headers, only one request reaches the upstream, mismatched route and gate are denied, unexpected status cannot be mistaken for success, and remote targets are rejected. They use a disposable loopback HTTP upstream, not Talos or hosted services.

The local-only Nextgen session composition can also exercise actual socket loss on issuance: after `MAPI_ADMIN_OWNER_ENABLED=1 npm run build:phase1-owner` and `just -f src/experiments/talos-poc/.justfile build`, run `node scripts/test-admin-talos-transport.mjs`. It creates a temporary workerd store, provisions a synthetic user and grant, resolves the real password session through the local Admin identity test bridge, and invokes the Talos issue RPC under the same fixed synthetic lifecycle allowance as the existing replay composition. The proxy drops the committed reply; the next identical request checks the original audited key ID and Location, one audit entry, and no repeated secret. This is local test code only, not an approved lifecycle authorization path. The separate local rotation and revoke loss cases remain in `verify.mjs`; this composition does not connect those to Admin sessions or establish hosted behavior.
