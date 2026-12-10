# Ory Talos on Cloudflare Workers

**Assessment** · December 2, 2026 · Projected production
**Analyzed source** · Ory Talos v26.2.0, `7fd7c2131500c3ce09006672e2aef66f9a96d9c3` · MaPi checkout `d30e245df8808ab5fa4b42cc21c4bd267ed46fab`

[Architecture and contract inventory](../../diagrams/talos-cloudflare/production/index.md) · [Deployment](../../diagrams/talos-cloudflare/production/deployment.html) · [Service boundaries](../../diagrams/talos-cloudflare/production/boundaries.html) · [Block decomposition](../../diagrams/talos-cloudflare/production/blocks.html)

[Worker decomposition follow-up and flow maps](worker-seams.md)

## Verdict

**A Workers-native port is plausible for issued keys and private online verification.** Keep one Talos deployment with a SQLite-backed Durable Object per project. Reuse the Go handlers, verifier and protobuf contracts where they fit. Replace the listener, native SQLite connector, config and secret sources, and process-lifetime jobs with Worker-hosted adapters. Keep issue, rotate, revoke, metadata and current-state verification under the same project authority. Separate operator authentication and machine ingress from that authority at the route and binding boundary. [Talos handler factory][boot] · [Persistence interface][persist] · [DO SQLite][cf-do] · [MaPi Talos plan][mapi]

**High-scale verification and production recovery are the deciding proofs.** One project per object scales across projects. A single busy project still converges on one active object, and global clients pay the trip to it on an online decision. A positive edge cache would change revocation semantics. The proposed production profile also requires an independently recoverable acknowledgment, even if the primary object is lost. An object transaction and its same-object point-in-time recovery cover different failure cases from replacement-primary recovery. [DO limits][cf-do-limits] · [MaPi recovery objective][mapi-recovery]

| Target | Feasibility | Main dependency |
| --- | --- | --- |
| Worker ingress over an upstream Talos deployment | High. Use it as a compatibility oracle or staged fallback. | Private upstream, edition-compatible persistence and correct forwarding. A Container can run the process, but its default disk is ephemeral. |
| Workers-native OSS issued-key profile | Plausible. Worth a bounded spike before committing to the port. | Portable handler, SQLite execution and crypto parity in the hosted isolate, plus a bounded per-project workload. |
| Broader OSS wire parity | Achievable in stages, with a larger test matrix. | Imported-key semantics and batch limits, self-revoke exposure, trusted client IP handling, secret rotation, token/JWKS compatibility and migration. |
| Commercial or Ory Network parity | A separate product and support decision. | Authorized artifacts and support, distributed cache and rate limiting, multi-node data and edition-specific behavior. Cloudflare substitutes would need their own contracts and qualification. |

[Talos edition matrix][edition] · [Talos API definition][proto] · [Container lifecycle][cf-container]

## What Talos runs today

The pinned Go binary exposes Cobra commands for serving and migrating. Deployment profiles include all-in-one, admin and public route adapters. A gRPC-Gateway registers the Go service directly and serves HTTP/JSON from the protobuf definitions. The Docker OSS topology runs the migration job first, then one backend against a volume-backed SQLite file. The default API and metrics listeners are 4420 and 4422. The gateway exposes health and version endpoints, with edition-dependent metrics and operational wiring. The OSS context and SQLite driver use `uuid.Nil` as their network ID. A package named `Public` implements verification helpers, but single and batch verify are **administrative wire routes**. The public-only adapter exposes proof-of-possession revoke and JWKS. Self-hosted admin requires an authenticating boundary supplied by the operator. [Docker OSS][compose] · [Gateway][gateway] · [Route adapters][adapter] · [OSS network ID][tenant] · [Admin protection][admin]

| Upstream operation | Data and control flow |
| --- | --- |
| Issue, inspect and list | Admin validates policy and request, mints an HMAC-authenticated issued credential and commits its lifecycle/metadata row. The fresh response includes the usable credential once. Issue request-ID duplicates return committed metadata. Get/list use indexed, scoped rows and signed cursors. |
| Rotate, patch and revoke | Admin patch changes metadata or restrictions. Rotate reads the predecessor, inserts the replacement and records the predecessor as superseded in one transaction. Admin revoke writes terminal state. The self-service path also mutates that same state after proof of possession. |
| Online verify | The verifier classifies the credential. For an issued key it checks HMAC, timestamp and prefix, then looks up the key ID and checks status/expiry and applicable IP restrictions. Imported keys use a network-scoped hash lookup. The result carries active status and credential facts. A successful HTTP exchange can carry `is_valid: false`. Upstream optionally caches verification by edition and asynchronously records last use. |
| Import, batch import and delete | Import and batch import write hash-backed rows, with per-item outcomes in batch. Imported keys have separate metadata update, revoke and delete paths. Bulk calls, request-ID behavior, imported hashes and cross-network migrations need exact parity fixtures. |
| Derive and verify capability tokens | The admin path verifies the parent, enforces scope subset and remaining lifetime, then signs a JWT with the active JWK or a macaroon with HMAC-backed material. JWKS publishes public JWT keys. Verification of those derived tokens is stateless and already minted tokens survive parent revocation until expiry under upstream semantics. |
| Maintenance and telemetry | Verification can enqueue debounced last-used work for a background batch. SQL exposes bounded issued-key expiry operations. No production caller for the expiry update or issued-key hard delete was located in the inspected OSS tree. Online verification checks expiry directly. OSS events and telemetry are separate from MaPi's proposed durable audit receipt. |

[Admin lifecycle and derivation][lifecycle] · [SQLite transactions][sqlite] · [Typed verification][verify-http] · [Credential routing and verification][verify] · [SQL statements][sql] · [Last-used tracker][last-use]

## Cloudflare projection

| Placement | Responsibility and tradeoff |
| --- | --- |
| Worker ingress and private service binding | Existing MaPi ingress authenticates operators and determines project from trusted context. It passes the raw key only to private Talos verification. It passes the verified principal and resource tuple to the permission adapter, then asks the authority to fence final admission. Permission to use a specific resource stays with the MaPi/Keto path. |
| Talos Worker and SQLite Durable Object | The Worker owns the narrow wire facade. One project object owns its rows, replay state, durable redacted audit, key-generation state and expiry/usage scheduling. Use a synchronous host transaction around SQL and any Go logic that can finish within it. Resolve external secrets and other async prerequisites before the transaction and validate epochs inside it. |
| Worker secrets or Secrets Store | Use versioned signing/verifying references. Qualify how per-project material is provisioned, rotated and recovered. Bind access to the Talos owner. Store only references in recovery metadata. JWT signing/JWKS and imported-key migration require separate conformance. |
| R2 and off-primary recovery control | Store authenticated snapshots and ordered redo through a separately permissioned recovery boundary. Create records immutably and use a conditional head update. Publish success only after a sealed record can reconstruct the result and the primary can serve its committed generation. Treat a timeout at either side as uncertain and reconcile under a fence. R2 consistency applies to per-object operations and does not furnish a distributed transaction. |
| D1 | Viable alternative for a relational primary with application-defined conditional writes and explicit primary reads on revocation-sensitive paths. `batch()` is transactional. Sequential sessions or a replica without a sufficient bookmark do not by themselves guarantee the freshest unrelated write. Use D1 only for an optional, rebuildable inventory projection if the DO stays authoritative and cross-project inventory becomes necessary. |
| KV, cache and asynchronous products | KV can carry stale-tolerant public metadata such as JWKS with an explicit publication and retirement window. Authorization, current tenant mappings and recovery fences need current state. Use DO alarms for bounded local maintenance. Consider Queues for optional redacted export with idempotent consumers if a durable consumer is required. |
| PostgreSQL via Hyperdrive | Useful Workers-first transitional variant if the database and exact driver or transport are qualified. Keep authorization-sensitive reads primary-directed with query caching disabled. The upstream OSS SQLite adapter cannot be pointed at Hyperdrive to enable an enterprise backend. |

[Service bindings][cf-bindings] · [DO SQLite][cf-do] · [Alarms][cf-alarms] · [Secrets Store][cf-secret] · [R2 consistency][cf-r2] · [D1 transactions][cf-d1] · [D1 sessions][cf-d1-read] · [KV consistency][cf-kv] · [Hyperdrive][cf-hyperdrive]

### Implementation options

- **Preserve Go via Wasm.** Start at `HTTPHandlerFromDependencies` and `Persister`, compare retaining the gateway with calling its generated server implementations directly, and measure both only if the first artifact fails the agreed budget. Replace file/URL config, DSN and native migrations, long-running trackers, tracing, and health listeners with bounded host adapters. MaPi has demonstrated a Go-to-DO SQLite bridge for another upstream application. Talos's Go 1.26 dependency graph, entropy source, SQL/UUID/time/error encoding, transaction callback behavior, Worker upload size, initialization, and steady-state CPU/memory still need a Talos build and measurement. [Talos dependencies][mod] · [MaPi prototype][prototype] · [Workers Wasm][cf-wasm] · [Workers limits][cf-w-limits]
- **Contribute a Cloudflare adapter upstream.** Propose an injectable Worker-facing config, storage and runtime composition path after proving it against an unchanged OSS oracle. This would reduce patch maintenance if accepted. Keep MaPi's tenant routing, permissions and recovery policy in integration code so an upstream change can focus on a generic host and persistence seam. Maintainer acceptance and edition support are open.
- **Reimplement the slice in TypeScript only if the runtime gate fails.** A native implementation simplifies binding and lifecycle integration. It assumes responsibility for wire drift, credential compatibility, constant-time verification, TTL/error behavior and security patch intake. Use the same oracle and fixtures. For a near-term rollout that needs existing full behavior, keep a private upstream deployment as the control and fallback while defining a single-writer migration.

For an existing Talos installation, prove migration with a fenced export and import. Carry canonical project ownership, key IDs, status and expiry, supported scopes and IP rules, revocation and replacement lineage, and any request IDs needed for replay. The new owner also needs access to the retained verification epochs. If migrating imports or JWTs later, qualify the original network IDs, hash lookup, issuer and signing key IDs before promising continuity. Test cursors against the new tenant mapping or publish an explicit restart-pagination boundary. Compare both owners in a read-only shadow and transfer write ownership only after reconciling the old authority's final generation. [SQLite schema](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/persistence/migrations/sqlite/000001_initial_schema.up.sql) · [MaPi recovery objective][mapi-recovery]

## Qualification sequence

1. **Pin the candidate and baseline.** Use v26.2.0 as the oracle. Capture the actual MaPi candidate revision, edition, build command, artifact digest and environment. Compare CLI/SDK payloads, canonical routes, error/status envelopes, empty results, filters, and cursors, with two synthetic projects. Decide explicitly how the fixed OSS network ID maps to independently provisioned object state and imported credentials. [MaPi PoC][mapi-poc]
2. **Prove the local transaction and wire.** In workerd, exercise issue → verify → rotate → old deny → new allow → revoke → deny; compare across a restart. Interrupt rotation between writes, race commands, retry a lost issue or rotation response, and test mismatched requester and request digest. Check decimal/time conversions, trusted IP behavior and scoped secret epochs. Verify that one-time material appears only in a committed fresh response. Compare native and Workers variants using synthetic payloads. [MaPi Talos plan][mapi]
3. **Measure hosted latency and freshness.** Run the existing proposed MaPi cohort of 10,000 keys across two projects, 100 total verifications/s for 30 minutes with a 70/30 hot-project split. Current tentative target is warm p95 ≤150 ms from the chosen region with 25% memory headroom and zero false allows or denied-route effects. Report p99, cold time, near/far placement, isolate memory and CPU, storage calls, cost and single-hot-project saturation. Distinguish the current published platform guidance (1,000 requests/s soft limit per object, 10 GB SQLite per paid object, 128 MB isolate memory, 1 second Worker startup) from achieved Talos capacity. Test a held permission response that resumes after revoke, plus dependencies becoming unavailable. [MaPi MVP targets][mapi] · [DO limits][cf-do-limits] · [Workers limits][cf-w-limits]
4. **Drill recovery and cutover.** Snapshot, acknowledge a revoke and scope-reducing rotation, then fence and replace the object. Recover every acknowledged change and key epoch before reopening, prove the old credential still fails, and keep adjacent projects unaffected. Inject missing redo, lost seal replies and old owner generations. MaPi's objective is zero lost acknowledged access-affecting changes and verified reopen within 60 minutes in the scoped primary-loss scenario. [MaPi production milestone][mapi-prod] · [MaPi recovery objective][mapi-recovery]

## Evidence and limits

The working evidence was a clean local checkout at the release tag, the current MaPi plan and active repository, and primary Ory and Cloudflare documentation. I traced ingress and notable handlers forward, searched the pinned SQL writers and call sites in reverse, reviewed the mode, config, crypto and maintenance wiring, and compared the current platform products. The upstream architecture chapter illustrates deployments across editions. Where it describes caching or topology generically, the pinned route adapters and OSS feature gates decide the baseline. No Talos Worker artifact, runtime result, performance result, migration, or Cloudflare deployment was produced by this assessment. The reported in-flight MaPi implementation still needs provenance. [Talos release][release] · [Observed OSS feature gates][cache] · [MaPi source assessment][mapi-assess]

[release]: https://github.com/ory/talos/releases/tag/v26.2.0
[edition]: https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/README.md#L105-L133
[mod]: https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/go.mod#L1-L51
[compose]: https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/docker-compose.oss.yaml#L12-L61
[boot]: https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/boot/handler.go#L68-L119
[gateway]: https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/server/http/gateway.go#L64-L109
[adapter]: https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/server/http/admin_adapter.go#L145-L202
[admin]: https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/docs/operate/security/admin-protection.md#L5-L24
[tenant]: https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/contextx/nid_oss.go#L14-L20
[proto]: https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/api/talos/v2alpha1/talos.proto#L46
[persist]: https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/persistence/driver.go
[lifecycle]: https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/service/api_keys.go
[sqlite]: https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/persistence/sqlite/driver.go#L179-L263
[sql]: https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/persistence/sqlc/queries.sql
[verify-http]: https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/service/public.go#L162-L217
[verify]: https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/verifier/verifier.go
[last-use]: https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/lastused/tracker.go#L91-L175
[cache]: https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/registry/factory.go#L174-L194
[cf-do]: https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/
[cf-do-limits]: https://developers.cloudflare.com/durable-objects/reference/faq/
[cf-w-limits]: https://developers.cloudflare.com/workers/platform/limits/
[cf-wasm]: https://developers.cloudflare.com/workers/runtime-apis/webassembly/
[cf-bindings]: https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/
[cf-alarms]: https://developers.cloudflare.com/durable-objects/api/alarms/
[cf-r2]: https://developers.cloudflare.com/r2/reference/consistency/
[cf-kv]: https://developers.cloudflare.com/kv/concepts/how-kv-works/
[cf-secret]: https://developers.cloudflare.com/secrets-store/integrations/workers/
[cf-d1]: https://developers.cloudflare.com/d1/worker-api/d1-database/
[cf-d1-read]: https://developers.cloudflare.com/d1/best-practices/read-replication/
[cf-hyperdrive]: https://developers.cloudflare.com/hyperdrive/concepts/how-hyperdrive-works/
[cf-container]: https://developers.cloudflare.com/containers/concepts/architecture/
[mapi]: ../../../.agents/plans/talos/PLAN.md
[mapi-poc]: ../../../.agents/plans/talos/milestone/00-poc.md
[mapi-prod]: ../../../.agents/plans/talos/milestone/03-production.md
[mapi-assess]: ../../../.agents/plans/talos/docs/assessment.md
[mapi-recovery]: ../../../.agents/plans/talos/docs/recovery.md
[prototype]: ../../../README.md#storage-and-transaction-boundary
