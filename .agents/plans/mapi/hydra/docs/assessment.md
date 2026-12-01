# Hydra conversion assessment

**Verdict.** The Workers and Go/Wasm port has passed its hosted functional spike and was approved for implementation. The current branch includes integrated staging paths. The remaining work is qualification of one exact candidate, including its public contract, live revocation, operational limits, and independent recovery. This is a Workers-first issuer with a hosted relational state dependency.

## Revision and evidence status

- **Upstream** Ory Hydra OSS v26.2.0, peeled to `0b84568fffccf151dc5e6c7955fdfb738555bf4b`. The Hydra test client, generated API specification, in-tree Fosite and SQL persister are read at that commit. [Release](https://github.com/ory/hydra/releases/tag/v26.2.0)
- **MaPi main** `a02dceee98eae1d1d5a1036d2885776f91423f03`. Contains the original spike, evidence and rolled-up Ory implementation plan.
- **MaPi integration** `866b9bd3ae30d5983dab6d912c639943d349bfb5`, the inspected head of [open PR #156](https://github.com/aRustyDev/MaPi/pull/156). Branch evidence is candidate-specific. The adopted decision is recorded as accepted on November 28, 2026, with a named patch owner. [Accepted decision](#e-06)
- **Observed earlier**. The hosted spike ran actual Hydra transactions over Hyperdrive to Neon and completed S256 code exchange, verified a signed ID token, and refreshed with an independent RP. It recorded rollback, cancellation and the ordered revocation matrix. The borrowed stock Kratos fixture explicitly closed the fence via its driver. Treat that as fixture evidence. [Spike](#e-06)
- **Observed in integration**. The branch replaces durable raw-cookie handling with a transient Nextgen adapter and documents staged browser and recovery journeys. Some recovery runs use actual hosted owner PITR with synthetic attestations, custody and downstream authority. Record each result's artifact and synthetic boundary. [Integration evidence](#e-09) · [Restore inputs](#e-11)
- **Open**. The first spike upload was 62.77 MiB against MaPi's 55 MiB budget. Later compact builds, matched hosted samples and separate profiling results leave exact-candidate total isolate memory, intermittent failures and some measured origins unresolved. A reproducible binary different from the prior hosted artifact has its own evidence history. [Runtime evidence](#e-12) · [Reliability #161](https://github.com/aRustyDev/MaPi/issues/161) · [Memory #162](https://github.com/aRustyDev/MaPi/issues/162)

## Source and target state boundaries

Hydra is a Go OAuth2/OIDC engine with a Fosite protocol core, SQL migrations and persisters, public and admin HTTP routing, login/consent handlers, JWK management, token storage and bounded janitor work. It delegates human login. Its protocol tables own registered clients, challenges, OAuth sessions, codes, token signatures, key sets and grant history. PostgreSQL is the selected backing database for MaPi. Client authentication, grant/session transaction scope and request-ID-linked token cleanup matter more here than general SQL portability. [Upstream runtime](#e-01) · [Token transactions and migration](#e-03) · [Challenge and consent routes](#e-04)

The MaPi public Worker resolves a registered issuer origin and project, then forwards selected protocol requests through a private service binding. Nextgen owns the browser/session decision for this workstream. MaPi binds the result to the authorization code or grant and checks the project-scoped session fence before credentials are released. The private Hydra reactor adapts Go's synchronous database contract to a request-scoped Worker bridge. Hyperdrive connects to PostgreSQL with issuer-side caching disabled. The release fence has its own SQLite state and does not replace the grant transaction. [Ingress](#e-07) · [Private engine](#e-08) · [Fencing](#e-10)

Deferred maintenance includes upstream inactive-token cleanup and bounded target reconciliation. The upstream cleanup CLI batches retention work. The target retains a durable outcome and cleanup job, and an object alarm can resume it. Completion depends on known committed or canceled older attempts plus confirmed grant-scope cleanup. A lost transport response is an unknown outcome until reconciled. [Upstream cleanup](#e-01) · [Scope and settlement](#e-10)

## Sizing work

Keep the established 55 MiB complete Worker upload gate. Compare with the [Workers platform limits](https://developers.cloudflare.com/workers/platform/limits/) at candidate freeze. Report owner-approved traffic parameters via existing issue #135. At a staging mix of 300 completed operations, a planned 30% refresh share would mean 90 refreshes. At the historical 27 logical bridge cycles per refresh, those alone would entail about 2,430 such cycles before cache effects, other operations, retries or cancellations. This is a load-model input. Verify warm/cold and simultaneous issuers, token exchange and refresh rates, p95/p99 latency, total isolate memory, Postgres contention, fan-out and Hyperdrive binding costs on one hosted candidate. Track logical bridge cycles, origin SQL executions, and measured physical wire trips separately. [Prior measurements](#e-06) · [Qualification #135](https://github.com/aRustyDev/MaPi/issues/135)

## Pinned evidence

<a id="e-01"></a>

### E-01 Upstream Go runtime, tracing and janitor

- [go.mod lines 1–62](https://github.com/ory/hydra/blob/0b84568fffccf151dc5e6c7955fdfb738555bf4b/go.mod#L1-L62)
- [cmd/server/handler.go lines 311–337](https://github.com/ory/hydra/blob/0b84568fffccf151dc5e6c7955fdfb738555bf4b/cmd/server/handler.go#L311-L337)
- [cmd/cli/handler_janitor.go lines 173–194](https://github.com/ory/hydra/blob/0b84568fffccf151dc5e6c7955fdfb738555bf4b/cmd/cli/handler_janitor.go#L173-L194)

<a id="e-02"></a>

### E-02 Upstream public routes and wire specification

- [oauth2/handler.go lines 43–62](https://github.com/ory/hydra/blob/0b84568fffccf151dc5e6c7955fdfb738555bf4b/oauth2/handler.go#L43-L62)
- [oauth2/handler.go lines 87–129](https://github.com/ory/hydra/blob/0b84568fffccf151dc5e6c7955fdfb738555bf4b/oauth2/handler.go#L87-L129)
- [spec/swagger.json lines 2057–2078](https://github.com/ory/hydra/blob/0b84568fffccf151dc5e6c7955fdfb738555bf4b/spec/swagger.json#L2057-L2078)
- [spec/swagger.json lines 2112–2155](https://github.com/ory/hydra/blob/0b84568fffccf151dc5e6c7955fdfb738555bf4b/spec/swagger.json#L2112-L2155)

<a id="e-03"></a>

### E-03 Token commits, rotation, revocation and SQL storage

- [oauth2/handler.go lines 946–958](https://github.com/ory/hydra/blob/0b84568fffccf151dc5e6c7955fdfb738555bf4b/oauth2/handler.go#L946-L958)
- [oauth2/handler.go lines 1168–1183](https://github.com/ory/hydra/blob/0b84568fffccf151dc5e6c7955fdfb738555bf4b/oauth2/handler.go#L1168-L1183)
- [oauth2/handler.go lines 1242–1264](https://github.com/ory/hydra/blob/0b84568fffccf151dc5e6c7955fdfb738555bf4b/oauth2/handler.go#L1242-L1264)
- [persistence/sql/persister_oauth2.go lines 689–699](https://github.com/ory/hydra/blob/0b84568fffccf151dc5e6c7955fdfb738555bf4b/persistence/sql/persister_oauth2.go#L689-L699)
- [persistence/sql/persister_oauth2.go lines 747–775](https://github.com/ory/hydra/blob/0b84568fffccf151dc5e6c7955fdfb738555bf4b/persistence/sql/persister_oauth2.go#L747-L775)
- [persistence/sql/migrations/20190400000001000000_oauth2.up.sql lines 1–33](https://github.com/ory/hydra/blob/0b84568fffccf151dc5e6c7955fdfb738555bf4b/persistence/sql/migrations/20190400000001000000_oauth2.up.sql#L1-L33)

<a id="e-04"></a>

### E-04 Admin challenges and consent scoping

- [consent/handler.go lines 32–62](https://github.com/ory/hydra/blob/0b84568fffccf151dc5e6c7955fdfb738555bf4b/consent/handler.go#L32-L62)
- [persistence/sql/persister_consent.go lines 40–67](https://github.com/ory/hydra/blob/0b84568fffccf151dc5e6c7955fdfb738555bf4b/persistence/sql/persister_consent.go#L40-L67)
- [x/oauth2_test_client.go lines 69–107](https://github.com/ory/hydra/blob/0b84568fffccf151dc5e6c7955fdfb738555bf4b/x/oauth2_test_client.go#L69-L107)

<a id="e-05"></a>

### E-05 Discovery, JWK publication and userinfo

- [oauth2/handler.go lines 511–584](https://github.com/ory/hydra/blob/0b84568fffccf151dc5e6c7955fdfb738555bf4b/oauth2/handler.go#L511-L584)
- [oauth2/handler.go lines 650–700](https://github.com/ory/hydra/blob/0b84568fffccf151dc5e6c7955fdfb738555bf4b/oauth2/handler.go#L650-L700)
- [jwk/handler.go lines 51–68](https://github.com/ory/hydra/blob/0b84568fffccf151dc5e6c7955fdfb738555bf4b/jwk/handler.go#L51-L68)
- [jwk/handler.go lines 94–115](https://github.com/ory/hydra/blob/0b84568fffccf151dc5e6c7955fdfb738555bf4b/jwk/handler.go#L94-L115)

<a id="e-06"></a>

### E-06 Historical spike and dated adoption decision

- [docs/hydra-phase-0-evidence.md lines 3–26](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/hydra-phase-0-evidence.md#L3-L26)
- [docs/hydra-phase-0-evidence.md lines 28–43](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/hydra-phase-0-evidence.md#L28-L43)
- [docs/hydra-adoption-decision.md lines 1–15](https://github.com/aRustyDev/MaPi/blob/866b9bd3ae30d5983dab6d912c639943d349bfb5/docs/hydra-adoption-decision.md#L1-L15)

<a id="e-07"></a>

### E-07 MaPi exposed routes and project-scoped challenge bridge

- [worker/hydra-ingress.js lines 11–39](https://github.com/aRustyDev/MaPi/blob/866b9bd3ae30d5983dab6d912c639943d349bfb5/worker/hydra-ingress.js#L11-L39)
- [worker/hydra-ingress.js lines 83–106](https://github.com/aRustyDev/MaPi/blob/866b9bd3ae30d5983dab6d912c639943d349bfb5/worker/hydra-ingress.js#L83-L106)
- [worker/hydra-ingress.js lines 108–156](https://github.com/aRustyDev/MaPi/blob/866b9bd3ae30d5983dab6d912c639943d349bfb5/worker/hydra-ingress.js#L108-L156)

<a id="e-08"></a>

### E-08 Private engine and session authority

- [worker/hydra.js lines 22–35](https://github.com/aRustyDev/MaPi/blob/866b9bd3ae30d5983dab6d912c639943d349bfb5/worker/hydra.js#L22-L35)
- [worker/hydra.js lines 50–98](https://github.com/aRustyDev/MaPi/blob/866b9bd3ae30d5983dab6d912c639943d349bfb5/worker/hydra.js#L50-L98)
- [worker/hydra.js lines 112–137](https://github.com/aRustyDev/MaPi/blob/866b9bd3ae30d5983dab6d912c639943d349bfb5/worker/hydra.js#L112-L137)
- [worker/hydra.js lines 263–267](https://github.com/aRustyDev/MaPi/blob/866b9bd3ae30d5983dab6d912c639943d349bfb5/worker/hydra.js#L263-L267)
- [worker/hydra-session-authority.js lines 35–57](https://github.com/aRustyDev/MaPi/blob/866b9bd3ae30d5983dab6d912c639943d349bfb5/worker/hydra-session-authority.js#L35-L57)

<a id="e-09"></a>

### E-09 Actual MaPi RP and staging boundaries

- [scripts/test-hosted-hydra.mjs lines 25–63](https://github.com/aRustyDev/MaPi/blob/866b9bd3ae30d5983dab6d912c639943d349bfb5/scripts/test-hosted-hydra.mjs#L25-L63)
- [scripts/test-hosted-hydra.mjs lines 131–154](https://github.com/aRustyDev/MaPi/blob/866b9bd3ae30d5983dab6d912c639943d349bfb5/scripts/test-hosted-hydra.mjs#L131-L154)
- [docs/hydra-132-staging-evidence.md lines 47–65](https://github.com/aRustyDev/MaPi/blob/866b9bd3ae30d5983dab6d912c639943d349bfb5/docs/hydra-132-staging-evidence.md#L47-L65)

<a id="e-10"></a>

### E-10 Release fencing, real logout and restart cases

- [worker/hydra.js lines 81–99](https://github.com/aRustyDev/MaPi/blob/866b9bd3ae30d5983dab6d912c639943d349bfb5/worker/hydra.js#L81-L99)
- [worker/hydra-revocation.js lines 10–27](https://github.com/aRustyDev/MaPi/blob/866b9bd3ae30d5983dab6d912c639943d349bfb5/worker/hydra-revocation.js#L10-L27)
- [scripts/test-hosted-hydra-races.mjs lines 35–58](https://github.com/aRustyDev/MaPi/blob/866b9bd3ae30d5983dab6d912c639943d349bfb5/scripts/test-hosted-hydra-races.mjs#L35-L58)
- [docs/plans/2026-11-25-gitnexus-plan-hydra-workers-wasm-rollout.md lines 29–54](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/plans/2026-11-25-gitnexus-plan-hydra-workers-wasm-rollout.md#L29-L54)

<a id="e-11"></a>

### E-11 Independent recovery and required production inputs

- [docs/recovery-independent-authorities.md lines 21–41](https://github.com/aRustyDev/MaPi/blob/866b9bd3ae30d5983dab6d912c639943d349bfb5/docs/recovery-independent-authorities.md#L21-L41)
- [docs/recovery-independent-authorities.md lines 135–158](https://github.com/aRustyDev/MaPi/blob/866b9bd3ae30d5983dab6d912c639943d349bfb5/docs/recovery-independent-authorities.md#L135-L158)

<a id="e-12"></a>

### E-12 Candidate-specific runtime and reliability evidence

- [docs/hydra-132-staging-evidence.md lines 837–859](https://github.com/aRustyDev/MaPi/blob/866b9bd3ae30d5983dab6d912c639943d349bfb5/docs/hydra-132-staging-evidence.md#L837-L859)
- [docs/hydra-132-staging-evidence.md lines 1293–1326](https://github.com/aRustyDev/MaPi/blob/866b9bd3ae30d5983dab6d912c639943d349bfb5/docs/hydra-132-staging-evidence.md#L1293-L1326)
- [docs/hydra-132-staging-evidence.md lines 1334–1374](https://github.com/aRustyDev/MaPi/blob/866b9bd3ae30d5983dab6d912c639943d349bfb5/docs/hydra-132-staging-evidence.md#L1334-L1374)
