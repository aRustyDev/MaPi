# Source and candidate assessment

**Verified upstream**. The proposed oracle is the public Ory Keto Community release v26.2.0. The tag was peeled to a commit and inspected. The repo uses Go, a generated HTTP client, v1alpha2 protobuf APIs and the Ory Permission Language. The pinned source carries the Apache-2.0 license and describes separate enterprise distributions. Edition-specific functionality and patch/maintenance commitments need a release-owner review. [Edition and source](#e-01)

**Verified MaPi**. Published MaPi main at the commit below contains the cross-owner local test harness, the initial Worker host, and the Ory rollout plan. The synchronous reactor in that pin has no WASI socket I/O. The local management proof and team ownership proof establish bounded test behavior, including project selection and synthetic reconciliation. They leave hosted Keto behavior open. [Runtime seams](#e-06) · [MaPi evidence](#e-08)

**Reported by the project owner**. Keto implementation is underway. The December 1 reconciliation found no attributable candidate ref or artifact in MaPi's published branches and PRs, local MaPi refs and worktrees, Keto tracking issue history, or GitHub deployment and workflow records. Candidate source, artifact, configuration and runtime evidence remain open in [W-001](github-issues.md#w-001).

## Implementation evidence and remaining work

| Evidence | What it establishes | What remains |
| --- | --- | --- |
| [Ory Keto Community v26.2.0](https://github.com/ory/keto/tree/e4393662cd2e744deeb79de77669e07b6ccf51f3) at `e4393662cd2e744deeb79de77669e07b6ccf51f3` | Verified source routes, handler behavior, schemas and policy engine. | Native runtime goldens in [W-002](github-issues.md#w-002) and candidate differential tests in [W-004](github-issues.md#w-004). |
| [MaPi main](https://github.com/aRustyDev/MaPi/tree/a02dceee98eae1d1d5a1036d2885776f91423f03) at `a02dceee98eae1d1d5a1036d2885776f91423f03` | Native ZITADEL/SQLite checks and list queries. The local proof exercises scoped user reads and queries. | Actual Keto-backed scoped checks and Admin list acceptance. [Native SQLite authorization resolver](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/upstream/overlay/apps/api/internal/storage/dialect/sqlite/authz_resolver.go#L40-L93) · [Local management-read proof](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/management-read-proof.md#L3-L9) |
| MaPi synthetic Durable Object owner fixture at the same main revision | Documented intent replay, commit/audit behavior and stale-route denial in local workerd. | Product grant receipt, authenticated owner and PostgreSQL authority integration in [W-005](github-issues.md#w-005), replacement-primary recovery in [W-008](github-issues.md#w-008), and handoff/rollback in [W-009](github-issues.md#w-009). [Local owner-fencing proof](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/team-ownership-proof.md#L3-L24) |
| MaPi Hydra evidence branch at `44ce9db10c756e8d78fa970d0576d28a60d8e78e` | Documented hosted Go/Wasm PostgreSQL commit, rollback, cancellation and lost-ack tests on Hydra. | Keto-specific bridge, OPL freshness and hosted capacity. [Hydra-only hosted PostgreSQL proof](https://github.com/aRustyDev/MaPi/blob/44ce9db10c756e8d78fa970d0576d28a60d8e78e/docs/hydra-phase-0-evidence.md#L3-L24) |

## Architecture and data flow

| Boundary | Pinned Keto behavior and relevance |
| --- | --- |
| Process and API | Go daemon builds separate HTTP read, write and OPL-syntax routing, plus gRPC registration and health. The generated client uses explicit Check route variants. MaPi owns caller authentication and access to the private adapter. |
| Policy model | OPL encodes namespace definitions, relations, subject-set rewrites and permissions in a TypeScript-shaped DSL. The watched config path loads/validates policy. The engine follows direct and indirect subject sets, invokes the SQL traverser and stops at configured depth or evaluation failure. |
| Graph persistence | PostgreSQL stores network-scoped relationship tuples and UUID mappings. Query paths include network ID and use typed relationship and subject filters. A single source DB network identifier is not evidence of MaPi tenant isolation. Keyset pagination supplies opaque tokens. |
| Mutations | Validate relation or batch payloads, then map external IDs and persist changes under a database transaction. PUT returns a created relationship and relative read locator. PATCH and filtered DELETE acknowledge success with 204. The source return codes do not supply a MaPi operation receipt. |
| Read and check | GetRelationships returns stored edges. Check computes an access decision, including possible inherited edges. A known object without relationships may have an empty relationship list and a denied check. The target validates each path independently. |
| Work and operations | Migrations, config watching, HTTP/SQL tracing, request logs, metrics and health checks are source operations. First scope needs pinned policy artifacts and explicit deploy-time migration. Continuous policy watching, broad relationship maintenance and inbound webhooks are outside the Keto slice. |

[Check and client](#e-02) · [Writes](#e-03) · [Listing](#e-04) · [OPL and evaluator](#e-05) · [Storage](#e-06) · [Telemetry](#e-07)

Resource drivers include depth, width of subject sets, candidate queries per check, cursor query shape, tuple/index growth, SQL round trips and DB connection/concurrent transaction pressure. Benchmark a hot project and preserve time for a second independent project's traffic. The proposal retains PostgreSQL and adds a bounded asynchronous ABI because upstream transactions and broad queries matter. A runtime port is feasible if the bridge passes the local and hosted fault gates. The current evidence does not establish that gate. A pinned Keto process with PostgreSQL is a fallback evaluation when Wasm or the hosted bridge is not supportable. [Conversion map](conversion-map.md) · [Capacity gate](../PLAN.md#candidate-capacity-gate)

## Pinned evidence

- [Ory Keto Community v26.2.0](https://github.com/ory/keto/tree/e4393662cd2e744deeb79de77669e07b6ccf51f3) resolves to `e4393662cd2e744deeb79de77669e07b6ccf51f3`.
- [Published MaPi main snapshot](https://github.com/aRustyDev/MaPi/tree/a02dceee98eae1d1d5a1036d2885776f91423f03) resolves to `a02dceee98eae1d1d5a1036d2885776f91423f03`.

<a id="e-01"></a>

### E-01 Go module, edition and license

- [go.mod lines 1–26](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/go.mod#L1-L26)
- [README.md lines 116–142](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/README.md#L116-L142)
- [LICENSE lines 1–14](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/LICENSE#L1-L14)

<a id="e-02"></a>

### E-02 Check routes, data shape, and actual client

- [internal/check/handler.go lines 54–65](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/check/handler.go#L54-L65)
- [internal/check/handler.go lines 127–202](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/check/handler.go#L127-L202)
- [internal/check/handler.go lines 248–333](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/check/handler.go#L248-L333)
- [internal/httpclient/api_permission.go lines 302–341](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/httpclient/api_permission.go#L302-L341)
- [internal/httpclient/api_permission.go lines 485–523](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/httpclient/api_permission.go#L485-L523)
- [internal/httpclient/api_permission.go lines 812–853](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/httpclient/api_permission.go#L812-L853)
- [internal/httpclient/api_permission.go lines 947–985](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/httpclient/api_permission.go#L947-L985)
- [contrib/docs-code-samples/simple-access-check-guide/01-check-direct-access/curl.sh lines 3–11](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/contrib/docs-code-samples/simple-access-check-guide/01-check-direct-access/curl.sh#L3-L11)
- [ketoapi/public_api_definitions.go lines 34–112](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/ketoapi/public_api_definitions.go#L34-L112)

<a id="e-03"></a>

### E-03 Tuple writes, transactions and client

- [internal/relationtuple/handler.go lines 35–61](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/relationtuple/handler.go#L35-L61)
- [internal/relationtuple/transact_server.go lines 136–174](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/relationtuple/transact_server.go#L136-L174)
- [internal/relationtuple/transact_server.go lines 198–238](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/relationtuple/transact_server.go#L198-L238)
- [internal/relationtuple/transact_server.go lines 271–315](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/relationtuple/transact_server.go#L271-L315)
- [internal/httpclient/api_relationship.go lines 270–295](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/httpclient/api_relationship.go#L270-L295)
- [internal/httpclient/api_relationship.go lines 423–451](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/httpclient/api_relationship.go#L423-L451)
- [internal/httpclient/api_relationship.go lines 856–884](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/httpclient/api_relationship.go#L856-L884)
- [internal/persistence/sql/relationtuples.go lines 329–368](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/persistence/sql/relationtuples.go#L329-L368)

<a id="e-04"></a>

### E-04 Listing and cursor behavior

- [internal/relationtuple/read_server.go lines 133–181](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/relationtuple/read_server.go#L133-L181)
- [internal/httpclient/api_relationship.go lines 602–674](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/httpclient/api_relationship.go#L602-L674)
- [internal/persistence/sql/relationtuples.go lines 246–275](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/persistence/sql/relationtuples.go#L246-L275)

<a id="e-05"></a>

### E-05 OPL parsing, graph traversal and bounded checks

- [internal/check/handler.go lines 398–464](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/check/handler.go#L398-L464)
- [internal/check/engine.go lines 78–125](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/check/engine.go#L78-L125)
- [internal/check/rewrites.go lines 33–81](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/check/rewrites.go#L33-L81)
- [internal/driver/config/opl_config_namespace_watcher.go lines 120–150](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/driver/config/opl_config_namespace_watcher.go#L120-L150)
- [internal/expand/handler.go lines 88–125](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/expand/handler.go#L88-L125)

<a id="e-06"></a>

### E-06 SQL network identity, runtime and deployment seams

- [internal/persistence/sql/persister.go lines 108–125](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/persistence/sql/persister.go#L108-L125)
- [internal/driver/registry_default.go lines 250–275](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/driver/registry_default.go#L250-L275)
- [internal/persistence/sql/traverser.go lines 53–101](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/persistence/sql/traverser.go#L53-L101)
- [worker/wasi.js lines 1–44](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/worker/wasi.js#L1-L44)
- [docs/plans/2026-11-25-gitnexus-plan-hydra-workers-wasm-rollout.md lines 67–77](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/plans/2026-11-25-gitnexus-plan-hydra-workers-wasm-rollout.md#L67-L77)

<a id="e-07"></a>

### E-07 Source telemetry, health and sensitive log fields

- [internal/driver/daemon.go lines 172–200](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/driver/daemon.go#L172-L200)
- [internal/driver/daemon.go lines 375–425](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/driver/daemon.go#L375-L425)
- [internal/driver/daemon.go lines 522–549](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/driver/daemon.go#L522-L549)
- [internal/relationtuple/read_server.go lines 143–150](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/relationtuple/read_server.go#L143-L150)
- [internal/persistence/sql/uuid_mapping.go lines 93–106](https://github.com/ory/keto/blob/e4393662cd2e744deeb79de77669e07b6ccf51f3/internal/persistence/sql/uuid_mapping.go#L93-L106)

<a id="e-08"></a>

### E-08 MaPi owner, delegated auth and local-only evidence

- [docs/reports/team-ownership-proof.md lines 3–19](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/team-ownership-proof.md#L3-L19)
- [docs/reports/management-read-proof.md lines 3–9](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/management-read-proof.md#L3-L9)
- [docs/plans/2026-11-25-gitnexus-plan-hydra-workers-wasm-rollout.md lines 73–83](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/plans/2026-11-25-gitnexus-plan-hydra-workers-wasm-rollout.md#L73-L83)
