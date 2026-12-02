# Ory Oathkeeper on Cloudflare Workers

**December 2, 2026 · Projected production · Architecture assessment**
**Source baseline** · Ory Oathkeeper OSS v26.2.0, `c84dbe07ecbf6f10154f04ec49b137a115155289` · MaPi `d30e245df8808ab5fa4b42cc21c4bd267ed46fab`
[Seam inventory and diagrams](../diagrams/oathkeeper-cloudflare/production/index.md) · [MaPi F-012 scope](https://github.com/aRustyDev/MaPi/blob/ea267e9021dca23e70f0ae91efca83400f34975c/.agents/plans/mapi/phase/03-parity/f-012-optional-iap.md) · [MaPi engineering plan](https://github.com/aRustyDev/MaPi/blob/ea267e9021dca23e70f0ae91efca83400f34975c/.agents/plans/mapi/PLAN.md) · [Pinned Ory release][release]

## Recommendation

**Build one standalone Oathkeeper Worker with a reusable policy core and an optional client SDK.** Keep proxy and private Decision API entrypoints on the same deployment and run the same evaluator in both. Retain MaPi’s existing routing Worker. When MaPi needs to preserve its final admission fence, have it call Oathkeeper’s private Decision entrypoint, then perform the protected dispatch itself. A standalone installation can instead route a protected application directly through Oathkeeper’s proxy. Choose one enforcement path per route. Use a separate control-plane Worker only when policy publishers need their own privileges and online release cadence. [Oathkeeper server][server] · [Existing MaPi ingress and authority boundary](https://github.com/aRustyDev/MaPi/blob/ea267e9021dca23e70f0ae91efca83400f34975c/.agents/plans/mapi/PLAN.md) · [Workers service bindings][bindings]

**Cloudflare-native feasibility is high for a scoped HTTP gateway, conditional for broad OSS compatibility.** Rule evaluation has no application database to port. The work is at the HTTP, configuration, matching, template, crypto and cache boundaries. Start with a TypeScript Worker shell and a deliberately constrained Oathkeeper policy profile. Compare against the pinned Go server. If existing rules depend on advanced matching or templates, spike a small Go/Wasm evaluator before committing to a rewrite of those semantics. A Worker fronting the upstream process is the quickest wire-compatible bridge and a useful control. The native reverse proxy, private Decision API, and optional policy publication can be proven separately. [Rule fetcher][fetch] · [Memory repository][repository] · [Workers WebAssembly][wasm] · [MaPi’s existing Go/Wasm boundary](https://github.com/aRustyDev/MaPi/blob/ea267e9021dca23e70f0ae91efca83400f34975c/README.md)

## Observed upstream architecture

| Component | Behavior at the OSS pin |
| --- | --- |
| Bootstrap | One Go `serve` process creates a shared driver and registry, then starts the HTTP reverse proxy on default port 4455, API on 4456 and a Prometheus runner. The API exposes a Decision middleware, rule listing and lookup, public-key JWKS, health and version. The rule API is read-only. [Server startup][server] · [Listener defaults][ports] · [Rules API][rules-api] |
| Rule loading | Operators write files, environment/inline configuration, or remote repositories. The fetcher loads JSON or YAML from supported sources, watches local files/config and reconfigures remote source membership. The pinned remote path fetches new or uncached sources on startup or configuration changes. It does not establish a periodic freshness SLA for a stable remote URL. The in-process repository validates and replaces its lists under a lock, retaining invalid rules separately. There is no SQL-backed rules CRUD service. [Fetcher and reload][fetch] · [Sources and decoding][sources] · [Memory repository][repository] |
| Match | The same matcher selects exactly one rule by protocol, method and URL. It cleans the path during matching and treats zero or multiple matches as errors. Rules use Ory’s delimited regexp or glob semantics. The pinned regexp engine uses `regexp2`. Glob has distinct feature support. A JavaScript `RegExp` or `URLPattern` swap needs evidence for the declared subset. [Rule behavior][rule-match] · [Regexp engine][regexp] · [Glob engine][glob] |
| Request evaluation | A request-local authentication session carries subject, metadata, matched rule context and outgoing headers. Authenticators run in order, advancing only if a handler says it is not responsible for the request. Invalid credentials or operational errors stop evaluation. Exactly one authorizer runs, then every configured mutator in order. Failure invokes the error-handler policy. [Pipeline][pipeline] · [Session initialization][session] · [Error handlers][errors] |
| Reverse proxy | Go’s reverse proxy sanitizes untrusted forwarded headers, matches and evaluates, applies output headers, rewrites the upstream URL and applies preserve-host or strip-path settings. It dispatches only after success. [Proxy][proxy] |
| Decision API | `/decisions` accepts HTTP methods through middleware, reconstructs target input from forwarded method/proto/host/URI where present, uses the same matcher and pipeline, then returns HTTP 200 with mutation headers on success. Failures follow the configured error handler. The caller owns whether and how to forward the original request. Because forwarded target fields influence the grant, expose this interface only to a trusted enforcing caller. [Decision handler][decision] |
| Integrations and caches | Cookie and bearer verification, OAuth2 introspection, JWT/JWKS, API credentials, permissions, and hydration can call configured services. Introspection and several other paths use process-local caches. Key files or configured URLs supply signing keys. The signing mutator adds a gateway JWT. The JWKS endpoint serves public projections from configured and per-rule key sets. CLI generation emits keys via stdout for an operator to store. [Handler registry][registry] · [Introspection][introspect] · [JWKS cache][keyfetch] · [Signing][signer] · [Public keys][jwks] · [Key generation][keygen] |

The OSS pin’s `keto_engine_acp_ory` calls `POST /engines/acp/ory/{flavor}/allowed` with an action/resource/subject/context payload. It is a distinct contract from modern Keto’s relation-tuple checks. A native Oathkeeper implementation should call the MaPi permission adapter or an explicit modern Keto adapter, with structural checks on the typed result. For example, an OpenAPI check can return HTTP 200 with `allowed: false`. [Legacy authorizer][legacy-keto] · [Modern Keto HTTP handlers][modern-keto]

## How the Ory services fit

| Owner | Role for the Oathkeeper Worker | Calls and identity context |
| --- | --- | --- |
| Kratos | Browser or API session authority. | Call its scoped `/sessions/whoami` adapter with the supported cookie or session token. Return a minimal subject and approved assurance/session facts. Kratos owns login, MFA/CSRF, credentials and revocation. [Kratos session contract][kratos] |
| Hydra | OAuth2/OIDC token issuer and live opaque-token authority. | Use authenticated introspection for opaque tokens and for routes that require live state. Verify supported JWT profiles against pinned issuer, audience, algorithm and public JWKS when offline expiry is acceptable. Keep issuer, OAuth client/grant lifecycle and token-endpoint semantics with Hydra. [Hydra production interfaces][hydra] |
| Keto | Relationship-based resource authorization. | Resolve the resource and relation from the approved MaPi route mapping. Pass verified subject and tenant/resource context through the scoped permission adapter. Check the decision value and, where required, its freshness. Graph and tuple writes stay with the Keto side. [Keto check contract][modern-keto] · [MaPi source specification](https://github.com/aRustyDev/MaPi/blob/ea267e9021dca23e70f0ae91efca83400f34975c/.agents/plans/mapi/docs/source-spec.md) |
| Talos | Machine credential authority. | Call a narrowly scoped private verify entrypoint and require the typed active result and route scopes. Raw credentials go only to the verifier. The chosen route can still require an independent Keto decision and MaPi final fence. Talos online verification is on an administrative wire surface in the inspected profile, so do not bind the whole admin surface. [Talos upstream][talos] · [Talos project][talos] |
| Polis | Enterprise SAML/OIDC SSO bridge and SCIM authority. | Typically upstream of the issuer or session flow, not in a gateway decision chain. Route a Polis endpoint through the gateway only where the issuer or IdP callback contract permits it. Polis retains assertion, callback and provisioning verification. [Polis project][polis] |

The **client SDK** would expose the typed decision interface and context verification for Workers that enforce a route themselves. It needs no signing key, global policy writer, or authority database grant. An **embeddable evaluator** can use the same policy package for an isolated, single-owner Worker that deliberately accepts fleet policy rollout responsibility. Other Ory Workers continue to implement their own protocols and validations. Compile-time reuse is separable from deployment topology.

## Cloudflare placement and consistency

| Placement | Role and implications |
| --- | --- |
| Worker plus Service Bindings | Public HTTPS on explicitly opted-in gateway routes. Expose Decision and rule inspection through capability-scoped private entrypoints. Use private binding targets for internal origins and adapters, or accredited HTTPS when an authority remains outside Workers. Lock down origin reachability and the Worker route failure mode. Normalize once and apply the same target semantics at matching and dispatch. Preserve streaming on supported proxy routes and explicitly constrain redirects, headers, body buffering and retries. [Service bindings][bindings] · [Workers routes][routes] · [Request behavior][request] · [Streams][streams] · [URL normalization][normalization] |
| Git and Worker versions | First release authority for policy: reviews, full-snapshot validation, then a generated policy digest pinned into the Worker version. Exact schema subset, policy digest and adapter versions belong to the release record. Rolling deployment can serve two versions, so conservative rollout alone cannot prove an instant global deny. [Worker versions and deployments][versions] |
| R2 | Optional private immutable rule snapshots, keyed by content digest and written by the release principal. Promote only a validated digest. If fetched at runtime, a cold isolate verifies it and fails admission when unavailable. A warm isolate may reuse only the identical pinned artifact. R2 object reads are strongly consistent, while separate objects and Worker deployments have separate commit boundaries. [R2 consistency][r2] · [R2 conditional operations][r2-api] |
| DO SQLite | Add a per-policy-scope activation authority only if online policy changes, an emergency hold or generation fencing are required. Write activation and its receipt atomically after immutable snapshot upload. On sensitive paths, get a current admission result from that authority or an already-qualified MaPi fence. A local TTL or an earlier generation read cannot prove immediate revocation during in-flight evaluation. The product must define when a request is admitted relative to a hold and measure the cost and availability of enforcing it. [DO SQLite][do] |
| D1 and KV | Leave both out of the initial data path. D1 is an optional future catalog or reporting read model when there are SQL queries that justify it. KV can cache immutable projections once warranted. Neither is selected to arbitrate live credential, permission or rule-revocation decisions. KV is eventually consistent, and replica reads in D1 require an explicit consistency strategy. [KV consistency][kv] · [D1 read replication][d1] |
| Worker secrets and public JWKS | If gateway signing is enabled, deploy key references independently of policy content and keep private material in Worker secrets or a dedicated signing boundary. Publish only public keys. Stage the next public key before signing with it and retain old public keys through the supported token TTL and clock-skew window. Keep separate gateway issuer/audience from Hydra. Runtime signing and rotation are later scope. [Workers secrets][secrets] · [Workers Web Crypto][crypto] · [Pinned signer][signer] |

## Porting choices and exit criteria

| Path | Feasibility and acceptance |
| --- | --- |
| Worker facade over upstream Go | Lowest initial compatibility work. Run the pinned binary in its normal environment or qualify a private Container and keep its config/keys outside the container’s ephemeral filesystem. Compare native and Worker-facing behavior for the same rules. The container path retains a process and its lifecycle in the request path. [Containers platform details][containers] |
| Native Worker, narrow HTTP profile | Best initial target. Start with exact, validated host/method/path rules, selected prefix patterns, one browser session route and one machine route, a bounded remote permission call, allowlisted header mutation and fixed JSON deny/error responses. Add an optional private `/decisions` adapter using the same core. This is a compatibility subset. Reject unsupported configuration at build time. |
| Hybrid Go/Wasm library | Promising when existing regexp/glob and Go template compatibility matters. Isolate the match/template or decision logic behind explicit inputs and outputs. Keep streams, outbound fetch, credentials, timeouts and per-request cancellation in the Worker shell. Prove async host-call behavior, CPU, bundle and cold startup with an actual Workers build. The current MaPi reactor shows a different Go/host adapter and is evidence for that pattern only. [Workers WebAssembly][wasm] · [Workers limits][limits] · [MaPi prototype](https://github.com/aRustyDev/MaPi/blob/ea267e9021dca23e70f0ae91efca83400f34975c/README.md) |
| Broad drop-in compatibility | Stage by observed use. Differentially qualify upstream loaders/reload, matching and path normalization, templates/captures, remote payloads, TLS/egress assumptions, token renewal and rotation, redirects/error selection, CORS, proxy host/strip semantics, streaming and WebSocket upgrades. Test the in-process Go gRPC interceptor separately if anyone uses it. Ory enterprise or Network behavior needs its own edition and acceptance criteria. [Pinned gRPC middleware][grpc] · [Ory access rules][ory-rules] · [Workers limits][limits] |

For an upstream contribution, first extract injectable rule, outbound HTTP, and key sources around the existing matcher and evaluator. Keep the current Go server as a host adapter and use the same fixture corpus against a Worker host adapter. That makes the value of preserving the Go core measurable before committing to a parallel evaluator. The analyzed OSS source uses Apache 2.0. [Pinned registry][registry] · [Repository interface][repo-interface] · [Source license][license]

### Qualification sequence

1. Record the exact two protected routes, the authority contracts and the rule subset. Keep the first MaPi machine-ingress cohort running with Oathkeeper disabled and use its verified outcomes as the comparison. Preserve the OAuth, browser callback and signed-webhook protocol gates. [MaPi tracked scope](https://github.com/aRustyDev/MaPi/blob/ea267e9021dca23e70f0ae91efca83400f34975c/.agents/plans/mapi/phase/03-parity/f-012-optional-iap.md)
2. Run pinned Oathkeeper and the Worker candidate against a synthetic shared corpus. Compare no-match and overlapping rules, ordered authenticator outcomes, header results and upstream dispatch counts. Exercise forwarded-header trust, canonical path agreement, redirects, repeated cookies, cancellation and body streaming. Freeze expected intentional compatibility differences by route before testing.
3. In hosted staging, compare three paths on the same rules: existing MaPi, MaPi with private Decision, and standalone proxy. Record end-to-end p50/p95/p99, cold start, CPU, memory, subrequests, origin trips and decisions per policy version from at least two locations. Include authority timeout, wrong tenant, negative typed response, stale session/key/permission and direct-origin tests. Use zero protected dispatch on reject or uncertain authority as the safety gate. Agree budget thresholds using the actual baseline. [Workers limits][limits] · [MaPi F-012](https://github.com/aRustyDev/MaPi/blob/ea267e9021dca23e70f0ae91efca83400f34975c/.agents/plans/mapi/phase/03-parity/f-012-optional-iap.md)
4. Rehearse rollout, bad config, prior digest restoration and the selected emergency deny procedure. If MaPi requires hold/revoke ordering across in-flight work, exercise the final fence against held authority responses and document the admission boundary before production enablement. Record measured blast radius and exact version provenance. [MaPi recovery objectives](https://github.com/aRustyDev/MaPi/blob/ea267e9021dca23e70f0ae91efca83400f34975c/.agents/plans/mapi/docs/recovery.md)

## Evidence and gaps

I traced the public proxy and Decision API, rule loaders and repository writers, request handlers, JWKS and signing paths, and partner and Cloudflare documentation. The Git tag is the publicly fetched OSS test baseline for this assessment. The proposal assumes operator-owned policy and an approved route subset. Actual route inventory, latency and freshness budgets, policy publication permissions, and the exact handling of in-flight admission are open. This was a source and platform review. Worker execution, performance, conformance, security controls and recovery remain unmeasured.

[release]: https://github.com/ory/oathkeeper/releases/tag/v26.2.0
[server]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/cmd/server/server.go#L219-L290
[ports]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/driver/configuration/provider_koanf.go#L201-L228
[rules-api]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/api/rule.go#L37-L72
[fetch]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/rule/fetcher_default.go#L147-L293
[sources]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/rule/fetcher_default.go#L296-L355
[repository]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/rule/repository_memory.go#L93-L157
[rule-match]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/rule/rule.go#L208-L229
[regexp]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/rule/engine_regexp.go
[glob]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/rule/engine_glob.go
[pipeline]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/proxy/request_handler.go#L161-L326
[session]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/proxy/request_handler.go#L329-L356
[errors]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/proxy/request_handler.go#L59-L160
[proxy]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/proxy/proxy.go#L50-L227
[decision]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/api/decision.go#L45-L124
[registry]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/driver/registry_memory.go#L353-L411
[introspect]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/pipeline/authn/authenticator_oauth2_introspection.go#L186-L299
[keyfetch]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/credentials/fetcher_default.go#L88-L211
[signer]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/credentials/signer_default.go#L29-L101
[jwks]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/api/credential.go#L44-L105
[keygen]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/cmd/credentials_generate.go#L18-L42
[grpc]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/middleware/grpc_middleware.go#L71-L155
[legacy-keto]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/pipeline/authz/keto_engine_acp_ory.go#L138-L185
[modern-keto]: https://github.com/ory/keto/blob/master/internal/check/handler.go
[ory-rules]: https://www.ory.com/docs/oathkeeper/api-access-rules
[kratos]: https://www.ory.com/docs/reference/openapi/to-session
[hydra]: https://www.ory.com/docs/hydra/self-hosted/production
[talos]: https://github.com/ory/talos
[polis]: https://github.com/ory/polis
[bindings]: https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/
[routes]: https://developers.cloudflare.com/workers/configuration/routing/routes/
[request]: https://developers.cloudflare.com/workers/runtime-apis/request/
[streams]: https://developers.cloudflare.com/workers/runtime-apis/streams/
[normalization]: https://developers.cloudflare.com/rules/normalization/
[versions]: https://developers.cloudflare.com/workers/versions-and-deployments/
[r2]: https://developers.cloudflare.com/r2/reference/consistency/
[r2-api]: https://developers.cloudflare.com/r2/api/workers/workers-api-reference/
[do]: https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/
[kv]: https://developers.cloudflare.com/kv/concepts/how-kv-works/
[d1]: https://developers.cloudflare.com/d1/best-practices/read-replication/
[secrets]: https://developers.cloudflare.com/workers/configuration/secrets/
[crypto]: https://developers.cloudflare.com/workers/runtime-apis/web-crypto/
[wasm]: https://developers.cloudflare.com/workers/runtime-apis/webassembly/
[limits]: https://developers.cloudflare.com/workers/platform/limits/
[containers]: https://developers.cloudflare.com/containers/concepts/architecture/
[repo-interface]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/rule/repository.go
[license]: https://github.com/ory/oathkeeper/blob/c84dbe07ecbf6f10154f04ec49b137a115155289/LICENSE
