# Local direct Talos verification differential

This synthetic-only experiment compares the existing private machine
verification with a direct call through the same pinned upstream admin adapter.
It constructs one Public and one Admin service and supplies their adapter to
the existing boot gateway via `PreBuiltAdmin`. The direct export uses that same
adapter, the existing issued-only credential routing, empty-request client IP
and cache contexts, gateway path annotation, and a gRPC transport stream. The
normal HTTP routes remain on the gateway. There is no cache or persisted
verification decision.

**Never deploy this fixture or its generated Wasm.** Build the canonical local
Talos fixture first using the pinned source and dependencies described in
[`../talos-poc/README.md`](../talos-poc/README.md). The build must leave its
fresh generated source, schema, native binaries and logrus module under
`.mapi/talos-poc/`. Run from the repository root with Node 24+, Go 1.26.9,
Wrangler, `patch`, and permission for loopback servers. Set `TALOS_SOURCE` to
the pinned source checkout when it is outside `.mapi/talos-upstream`:


```sh
TALOS_SOURCE=/absolute/path/to/talos-git node src/experiments/talos-direct-differential/run.mjs
```

The runner checks selected verifier, gateway, context and factory source preimages
against the pinned upstream Git commit and checks the generated Wasm entry
against the tracked overlay. These checks do not authenticate the entire build
tree or the prebuilt native binaries. The runner copies that source and the tracked fixture into a temporary tree,
applies the checked-in local-only patches, compiles a separate reactor, and
starts two native servers and one workerd bound to loopback with synthetic
credentials and disposable SQLite persistence. It deletes the temporary tree
on exit. The generated artifact never replaces the canonical build. The
expected final line is `Direct differential synthetic matrix passed`.

It compares decisions for valid, malformed, uninitialized and foreign project,
expired, rotated and revoked keys, wrong-IP restrictions, and injected SQLite
read failures. It separately compares a mismatched owner/project request and
checks the rejected IP case for SQLite changes. Lifecycle mutations prepare the
fixture. It does not exercise concurrency, held dispatch, all failure modes,
full authorization composition or hosted deployment. The two calls are
sequential; no result proves atomicity or ongoing revocation guarantees.
[Local findings and remaining gaps](../../../docs/src/reports/talos-local-memory-profile.md#direct-verification-differential)
