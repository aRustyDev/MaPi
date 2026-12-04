# Talos assessment

This is an evidence-led continuation of the Talos lane in [MaPi #131](https://github.com/aRustyDev/MaPi/issues/131). The implementation is reported underway. The [implementation provenance review](#implementation-provenance) records what the available chats, worktrees and GitHub evidence establish. The checked MaPi main revision shows the planned service binding and permission boundary. The published Talos release is the comparison baseline. [MaPi evidence](#e8) · [Provenance work](github-issues.md#w-001)

## Implementation provenance

On December 1, 2026, the MaPi chats described issue decomposition, edition choices and the proposed `API_KEY.verifyKey` service binding. The listed MaPi worktrees, temporary MaPi checkouts and available refs did not expose a Talos implementation revision. The GitHub branch, PR and Actions searches and tracker cross-references did not identify a build tied to a MaPi Talos commit. [MaPi port tracker](https://github.com/aRustyDev/MaPi/issues/131) · [Edition qualification](https://github.com/aRustyDev/MaPi/issues/139) · [Adoption decision](https://github.com/aRustyDev/MaPi/issues/141) · [Implementation issue](https://github.com/aRustyDev/MaPi/issues/145)

The verified MaPi design reference is `a02dceee98eae1d1d5a1036d2885776f91423f03`. Talos v26.2.0 at `7fd7c2131500c3ce09006672e2aef66f9a96d9c3` is the upstream comparison source. The December 1 review did not verify an implementation revision, artifact or runtime result. Later prototype evidence records the exact MaPi revision, build command and digest, runtime environment and SDK comparison. [Prototype provenance and results](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-prototype.md) [Pinned MaPi design](#e8) · [Provenance issue](https://github.com/aRustyDev/MaPi/issues/194)

## What the pinned source does

Talos is a Go service with Cobra entry points, a configurable admin/public or all-in-one HTTP handler, a registered gRPC-Gateway JSON API, generated SDK and CLI calls, and a persistence interface. Source DTOs use protobuf and buf validation. AIP-style filter expressions cover supported list queries. Health/version endpoints are separate. The inspected self-hosted fork point documents single-instance embedded SQLite in OSS and external PostgreSQL, multi-node and distributed capabilities under Ory Enterprise. The OSS SQLite adapter opens a native database via the Go driver and limits its connection pool to one. It is an adapter port to use Cloudflare-managed SQLite. Review legal and production-support evidence for the chosen distribution separately from source availability. [Runtime](#e1) · [CLI and wire](#e2) · [Operations](#e7)

| Flow | Verified source boundary | Conversion implication |
| --- | --- | --- |
| Issue | Validate and normalize, enforce policy, mint a secret, insert a scoped row, send metadata and one-time secret. A duplicate request ID is read back by network and yields metadata. | Preserve one-time delivery and tenant binding. Add an explicit requester and digest check before returning replay metadata. |
| Verify | Validate the request, classify the credential, select scoped durable key data, enforce status and expiration, then return typed verification results and permitted scopes. Internal verification errors can arrive as a false result on a successful HTTP exchange. | Use typed results, with a separate invalid and unavailable boundary. A status 200 alone never permits dispatch. |
| Rotate/revoke | Rotation reads active predecessor and commits new row plus old-key retirement atomically. Revoke sets terminal status and invalidates verifier cache. | Preserve immediate predecessor retirement and establish a release fence for all new admissions after acknowledgment. |
| Metadata | Get scopes by network and key. List applies actor and status filters with descending key-ID keyset ordering and a network-bound cursor. Usage is optional. | Reproduce list and detail separately, including unused keys and empty results. |
| Background | Expiry queries are bounded. Last-used tracking batches updates by network and key kind, separate from synchronous verification status. | Restrict growth and keep stale wake-ups from reopening a terminal key. |

[Issue and persistence](#e3) · [Rotation and revoke](#e4) · [Read models](#e5) · [Verify](#e6) · [Background and telemetry](#e7)

## Compatibility and feasibility

Issued keys, private verification and the scoped administrative lifecycle are the first slice. Imported keys, self-service revoke, public derivation/JWKS, stateless JWT or macaroon credentials, generic source administration, policy DSL replacement, and deployment of other MaPi components sit outside this plan. Commercial rate-limit/distributed cache behavior requires a selected edition and separate evidence. Ory Network's preview documents related client behavior and remains a distinct deployment profile.

The native option looks feasible for bounded independent projects if the Wasm build, secrets integration, SQL schema and transactional write path pass the existing hosted proof. An unrestricted database/sql or native file interface is not evidence that the Worker port works. Commercial builds require authorized access and support confirmation. A retained service is the fallback if the owned runtime, migration or edition cannot pass. The pinned prototype covers the local SQLite binding and immediate revocation. The integrated hosted path still needs end-to-end latency and recovery evidence. [Ory Network overview](https://www.ory.com/docs/network/talos) · [Release](https://github.com/ory/talos/releases/tag/v26.2.0) · [Cloudflare binding-backed storage](https://developers.cloudflare.com/workers/databases/connecting-to-databases/)

## Pinned evidence

- [Talos v26.2.0](https://github.com/ory/talos/tree/7fd7c2131500c3ce09006672e2aef66f9a96d9c3) resolves to `7fd7c2131500c3ce09006672e2aef66f9a96d9c3`.
- [MaPi main evidence](https://github.com/aRustyDev/MaPi/tree/a02dceee98eae1d1d5a1036d2885776f91423f03) is pinned at `a02dceee98eae1d1d5a1036d2885776f91423f03`.

The Go CLI and SDK are the copies in the Talos source pin. Compare a deployed candidate against those exact artifacts.

<a id="e1"></a>

### E1 Edition and runtime

- [README.md lines 105–133](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/README.md#L105-L133)
- [go.mod lines 1–51](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/go.mod#L1-L51)
- [internal/boot/handler.go lines 68–119](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/boot/handler.go#L68-L119)
- [internal/server/http/gateway.go lines 65–109](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/server/http/gateway.go#L65-L109)

<a id="e2"></a>

### E2 Client and gateway protocol

- [cmd/key.go lines 414–451](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/cmd/key.go#L414-L451)
- [cmd/key.go lines 559–590](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/cmd/key.go#L559-L590)
- [cmd/key_issued.go lines 67–99](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/cmd/key_issued.go#L67-L99)
- [cmd/key_issued.go lines 132–160](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/cmd/key_issued.go#L132-L160)
- [cmd/key_issued.go lines 298–327](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/cmd/key_issued.go#L298-L327)
- [internal/client/generated/api_api_keys.go lines 1440–1456](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/client/generated/api_api_keys.go#L1440-L1456)
- [internal/client/generated/api_api_keys.go lines 2586–2601](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/client/generated/api_api_keys.go#L2586-L2601)
- [api/talos/v2alpha1/talos.proto lines 66–115](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/api/talos/v2alpha1/talos.proto#L66-L115)
- [api/talos/v2alpha1/talos.proto lines 163–205](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/api/talos/v2alpha1/talos.proto#L163-L205)
- [internal/server/http/gateway.go lines 225–249](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/server/http/gateway.go#L225-L249)

<a id="e3"></a>

### E3 Issuance and duplicate behavior

- [api/talos/v2alpha1/talos.proto lines 738–773](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/api/talos/v2alpha1/talos.proto#L738-L773)
- [internal/service/api_keys.go lines 240–291](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/service/api_keys.go#L240-L291)
- [internal/service/api_keys.go lines 292–335](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/service/api_keys.go#L292-L335)
- [internal/persistence/migrations/sqlite/000001_initial_schema.up.sql lines 5–38](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/persistence/migrations/sqlite/000001_initial_schema.up.sql#L5-L38)
- [internal/persistence/migrations/sqlite/000001_initial_schema.up.sql lines 69–88](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/persistence/migrations/sqlite/000001_initial_schema.up.sql#L69-L88)

<a id="e4"></a>

### E4 Atomic replacement and terminal revocation

- [api/talos/v2alpha1/talos.proto lines 809–862](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/api/talos/v2alpha1/talos.proto#L809-L862)
- [internal/persistence/sqlite/driver.go lines 193–263](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/persistence/sqlite/driver.go#L193-L263)
- [internal/service/api_keys.go lines 395–436](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/service/api_keys.go#L395-L436)
- [internal/service/api_keys.go lines 572–620](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/service/api_keys.go#L572-L620)

<a id="e5"></a>

### E5 Scoped metadata and pagination

- [internal/service/api_keys.go lines 339–365](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/service/api_keys.go#L339-L365)
- [internal/service/pagination_helper.go lines 41–99](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/service/pagination_helper.go#L41-L99)
- [internal/service/api_keys.go lines 856–905](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/service/api_keys.go#L856-L905)
- [internal/persistence/sqlc/queries.sql lines 71–104](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/persistence/sqlc/queries.sql#L71-L104)

<a id="e6"></a>

### E6 Verification and cache

- [internal/service/public.go lines 162–214](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/service/public.go#L162-L214)
- [internal/verifier/verifier.go lines 185–211](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/verifier/verifier.go#L185-L211)
- [internal/verifier/verifier.go lines 559–582](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/verifier/verifier.go#L559-L582)
- [internal/registry/factory.go lines 174–194](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/registry/factory.go#L174-L194)
- [internal/persistence/sqlc/queries.sql lines 21–35](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/persistence/sqlc/queries.sql#L21-L35)

<a id="e7"></a>

### E7 Operational wiring and background work

- [internal/server/http/gateway.go lines 89–109](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/server/http/gateway.go#L89-L109)
- [internal/tracing/tracer_oss.go lines 11–16](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/tracing/tracer_oss.go#L11-L16)
- [internal/metrics/collector.go lines 187–214](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/metrics/collector.go#L187-L214)
- [internal/lastused/tracker.go lines 91–146](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/lastused/tracker.go#L91-L146)
- [internal/service/api_keys.go lines 316–327](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/service/api_keys.go#L316-L327)
- [internal/persistence/sqlite/driver.go lines 38–70](https://github.com/ory/talos/blob/7fd7c2131500c3ce09006672e2aef66f9a96d9c3/internal/persistence/sqlite/driver.go#L38-L70)

<a id="e8"></a>

### E8 MaPi integration boundary

- [docs/plans/2026-11-25-gitnexus-plan-hydra-workers-wasm-rollout.md lines 66–83](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/plans/2026-11-25-gitnexus-plan-hydra-workers-wasm-rollout.md#L66-L83)
- [docs/src/diagrams/api-and-integrations/worker-seams-api-key-request.html lines 205–220](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/src/diagrams/api-and-integrations/worker-seams-api-key-request.html#L205-L220)
- [docs/src/diagrams/worker-architecture/worker-seams.html lines 403–420](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/src/diagrams/worker-architecture/worker-seams.html#L403-L420)
