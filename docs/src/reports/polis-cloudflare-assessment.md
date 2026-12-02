# Ory Polis on Cloudflare Workers

**Assessment date** 2026-12-02 · **Target** production · **Source** Ory Polis 26.2.0 source manifest at `e13ed6541ec026dc37243f975b6d88be9488b687` (upstream main, July 27, 2026). [Pinned source][polis] · [Architecture and evidence inventory][seams]

## Feasibility

**A Cloudflare-native Polis core is achievable as a source-level port.** Start with the embedded TypeScript controllers behind a small Workers HTTP adapter, a D1 connection catalog, and SQLite-backed Durable Objects for short-lived login state. The best first milestone is one complete SP-initiated SAML login that issues a Polis OAuth code and token. Run a corresponding upstream OIDC-provider journey before calling the federation core complete. Full self-hosted parity is a larger product effort because the upstream portal, background jobs, storage adapter semantics, and optional enterprise features have their own dependencies. [Controller composition][core] · [Custom driver contract][driver] · [Container entry point][docker]

| Scope | Assessment | Work that determines feasibility |
| --- | --- | --- |
| Worker in front of stock Polis | Low source effort, high compatibility potential | Route a Worker to the existing Node container and DB. This is a transition or rollback option. Evaluate Cloudflare Containers if a Cloudflare-hosted Node runtime matters. [Dockerfile][docker] · [Cloudflare Containers][containers] |
| SP-initiated SAML → Polis OAuth | Good first target, moderate refactor | Preserve connection resolution and assertion validation. Extract a Worker-safe composition root, move long-lived state into D1, and add transactional flow transitions in DOs. |
| OIDC IdP → Polis OAuth/OIDC | Feasible with distinct compatibility gates | Static imports, a Fetch-based provider transport, OIDC callback recovery, signing-key lifecycle, and provider parity. Approve any private Ory/Hydra routing separately. [OIDC provider transport][oidchttp] · [Callback and token controller][oauth] |
| SCIM API and webhooks | Feasible, substantial consistency and delivery work | Preserve wire behavior, make tenant context explicit, and qualify D1 transactions, async delivery semantics, and downstream duplicate handling. [Directory composition][directory] · [Hosted event callback][eventcallback] |
| Portal and broader parity | Higher effort and high variance | Qualify Pages Router API / SSR, NextAuth and email path, rewrites, imports, old data, scheduled Google sync, operational recovery and enabled enterprise features. [App manifest][app] · [Rewrites][rewrites] · [Enterprise scope][ee] |

**Recommended route**: keep upstream as the semantic baseline and make a narrow Workers extension to the library. Keep the original Node entry point for compatibility. Make the native entry point compose the same controller logic with injected binding-backed stores, explicit job handlers, and a small number of transactional operations. Keep UI work and SCIM off the critical path for the first login proof. Workers plus Hyperdrive is a sensible migration bridge if existing PostgreSQL data or the cutover dominates, provided the chosen driver is qualified. Hyperdrive improves connectivity and leaves PostgreSQL authoritative. [Hyperdrive Postgres drivers][hyperdrive]

## What upstream runs

- **Public server and management surfaces.** The self-hosted build serves a standalone Next.js app on port 5225. Next API routes initialize `@boxyhq/saml-jackson` from the local `npm/` package using a cached promise. Browser portal, management APIs, NextAuth, SCIM, OAuth/OIDC, SAML metadata and logout ship together. Both Helm probes call a health handler that awaits initialization. The code structure is modular inside the release. [App manifest][app] · [Bootstrap][bootstrap] · [Helm probes][helm] · [Health route][health]
- **SSO federation.** The authorize route resolves an active IdP from tenant/product/client or connection hints and writes a short-lived session. The browser completes SAML or OIDC at the IdP. Polis correlates RelayState or OIDC state, checks configuration and protocol evidence, maps claims, stores a Polis authorization code and redirects to the relying party. Token exchange validates redirect URI, credentials and/or PKCE as applicable, stores an opaque access token and optionally returns a signed ID token. UserInfo reads the stored token. The storage default TTL for session/code/token is 300 seconds. Preserve the upstream product/tenant checks, discovery and JWKS contracts. [SSO request and session creation][ssohandler] · [SAML callback][samlcb] · [OIDC callback][oidccb] · [Code and token exchange][exchange] · [Defaults][defaults]
- **Connection catalog and keys.** Management, setup links and optional preloaded files feed the same connection controllers. Indexes support reverse SAML issuer and client lookups, tenant/product scoping, and administration. OIDC JWS keys are configured separately from the default SAML X.509 signing/decryption key. X.509 bootstrap can generate and write a default certificate if absent or expired, and caches it in process. Provision stable keys outside the request path and qualify rotation across Workers versions. [Composition and preload][core] · [Connection controller][conn] · [X.509 bootstrap][cert] · [Environment configuration][env]
- **SCIM directory and delivery.** The SCIM handler dispatches Users and Groups through DirectorySync. Scoped stores maintain directory configuration, users, groups and memberships. Provider callbacks emit events after state changes. Embedded use can supply a callback. The stock service can send synchronously or enqueue in its database for periodic webhooks, optionally logging outcomes. Google reconciliation also writes through DirectorySync. There is no synchronous SCIM lookup in the primary SSO flow traced here. [Directory composition][directory] · [Users][scimuser] · [Groups][scimgroup] · [Event callback][eventcallback] · [Batch delivery][batch] · [Google sync][google]
- **Storage.** The default is TypeORM/PostgreSQL, with other engines including the native `better-sqlite3` driver. The abstracted driver is a namespace/key store with secondary indexes, listing/paging and TTL. `Store` hashes keys and index values and `DB` serializes and optionally encrypts records. SQL writes update the value, TTL and applicable index entries inside a driver transaction. A native adapter needs those semantics and equivalent import behavior for existing installations. [Default DB][defaults] · [Storage wrapper][store] · [Driver bootstrap][db] · [SQL storage][sql]

## The refactor that matters most

The existing driver can make a **single** write atomic. A login callback currently writes the code and then deletes the session. Token exchange reads the code, validates and computes a response, inserts the token, and attempts a separate code delete whose error is ignored. A driver swap cannot turn those sequences into cross-record transactions. The observed ordering establishes the need for concurrency and failure tests. [SAML callback][samlcb] · [OIDC callback][oidccb] · [Token exchange][exchange] · [Driver contract][driver]

Give each login a random Durable Object identity. Keep its session, code, and token together. Make the callbacks compare and atomically consume the expected unexpired session and insert the code. Make token exchange compare and atomically consume the expected unexpired code and insert the token. Validate client binding and prepare signatures before the compare-and-commit. Commit only if the state version still matches. Check expiry on each access and use alarms for cleanup. Preserve the public contract by making new handles opaque and routable or by reviewing a server-side lookup design. Verify size, client assumptions and legacy-handle routing before selecting the format. A per-flow DO limits contention and avoids mutable cross-tenant request state. [SQLite DO storage][do] · [DO alarms][alarms]

Two failure boundaries remain:

1. **OIDC provider redemption.** A provider can consume its code before Polis durably completes the callback. A DO transaction cannot include the provider's HTTPS request. A bounded, expiring claim for callback work and a restart-login outcome for ambiguous redemption are the proposed first design. Test expiry and crash recovery before enabling this path.
2. **Configuration revocation.** D1 catalog checks and DO transitions use separate consistency domains. Use an authoritative D1 read for trust configuration and define whether an operation already admitted under an earlier configuration may finish. If the product requires a strict cutoff, qualify a tenant-scoped authority that serializes disable and issuance or move the required config and state into the same transactional owner. Define existing token and IdP logout behavior separately. [D1 read consistency][d1reads] · [DO storage isolation][do]

## Cloudflare placement

| Resource | Proposed responsibility | Unresolved constraint |
| --- | --- | --- |
| Federation Worker and static assets | Public authorize, callback, token, UserInfo, discovery and metadata. Separate operator authentication on management routes. | Hosted size, startup, XML CPU/memory and OIDC egress. Portal may qualify separately via vinext beta and its compatibility check. [Workers limits][limits] · [Next.js guide][next] |
| Federation D1 | Strongly read connection configuration, secondary indexes, setup data and key metadata. Keep application-level encryption and key versions for persisted secrets. | Preserve lookup and mutation semantics, sizing, regional latency and revocation behavior. D1 batches can atomically write within one DB. [D1 API][d1] · [D1 limits][d1limits] |
| Flow Durable Objects | Coordinated short-lived session, code and token authority with atomic transitions and expiry. | One consistency boundary per flow. Test key migration, eviction, recovery epochs, ambiguous response and load. [DO API][do] · [DO limits][dolimits] |
| Directory Worker and separate D1 | SCIM and directory admin, tenant-scoped membership, directory configuration, outbox and delivery receipts. Keep integrity-sensitive state and outbox in one transaction domain. | For conditional read-modify-write, prove a batch of guarded statements, constraints and an outbox conditional on successful mutation. Confirm directory size, group queries and revoke behavior. [D1 API][d1] |
| Cron and Queues | Directory Worker leases and relays committed outbox rows. Consumer leases each delivery, sends webhooks, persists outcomes and acknowledges after durable success. Use a dead-letter queue for exhausted messages. | Delivery is at least once. Preserve stable event IDs and qualify recipient deduplication plus ordering and retry needs. A consumer may deliver twice if the recipient succeeded before the receipt commit. [Queue guarantees][queues] · [Retries and acknowledgments][retry] |
| Worker secrets | Federation signing, encryption and operator bootstrap keys. Directory encryption and bootstrap credentials use separate bindings. | Prove overlap rotation and recover key versions. Scope per-connection secrets to their owning catalog. |
| Workers KV and R2 | Optional KV for cacheable public projections with accepted staleness. Optional private R2 for encrypted, access-controlled exports and restore packages. | Keep current auth policy and login state in authoritative storage. Add R2 after export ownership and retention are defined. [KV consistency][kv] · [R2 consistency][r2] |

Splitting Federation from Directory Sync is a release boundary for the eventual system. They can version their APIs and stores separately, avoid runtime calls between each other on sign-in and SCIM hot paths, and isolate XML/crypto traffic from provisioning and webhook bursts. Keep each domain's control and data plane together initially. The Directory Worker can own ingress, relay and consumer handlers in one release. Extract the consumer when deployment contention or a narrower egress grant justifies the extra delivery-state contract. [Seam decisions and contract walkthroughs][seams]

## MaPi integration option

Treat Polis as an optional federation capability. If MaPi adopts it, an owned login adapter can use Polis as the upstream OAuth/OIDC broker, resolve or link the scoped identity, and hand the outcome to MaPi’s existing session and final issuer authorities. A directory webhook could feed a separate idempotent identity-projection handler. Identity linking, deprovisioning and active-session revocation need an explicit contract and policy. The current MaPi plan assigns the application issuer and identity/session responsibilities independently. [MaPi roadmap][mapi] · [MaPi dependency register][dependencies]

## Validation and release gates

| Gate | Passing evidence |
| --- | --- |
| 1. Runtime and route baseline | Pin source and lockfiles, map public and operator routes and response shapes, and match the Node oracle with a minimal Worker adapter in workerd. Capture cold import, bundle size and CPU/memory by route. Preserve the tenant/product and redirect rules on both request and callback. |
| 2. Federation minimum | SP-initiated signed SAML POST through token and UserInfo plus one OIDC IdP path, including PKCE and JWKS as applicable. Qualify redirect and POST bindings, signing and deployment rotation, optional encrypted assertions before offering that feature, invalid/expired/mismatched inputs, restarts and duplicate callbacks/exchanges. Require one committed code and one committed token for concurrent retries. |
| 3. Directory and delivery | Two tenant/directory scopes under concurrent load, user/group/membership and deactivation parity, atomic mutation/outbox, retried publication, receipt-before-ack, ambiguous webhook delivery, per-directory ordering or documented reconciliation, and dead-letter recovery. Decide with consumers how async delivery changes the stock synchronous mode. |
| 4. Production qualification | Test hosted platform limits and region/tenant latency, live IdP interop, metrics and failure drills, key rotation and recovery. Use one writer per domain on cutover, dry-run data conversion and rehearse old-handle drain and rollback. Inventory portal/setup/SSO traces, logout, IdP-initiated login, SAML-to-SAML and any enabled Ory Enterprise features before claiming parity. |

**Sizing and effort assumptions.** Estimates above are relative engineering scope for a new installation with a small IdP matrix and headless setup. Full parity effort depends on enterprise licensing and routes, existing installations, cross-directory volume, required revocation semantics, supported IdPs, and the reach of the upstream-compatible patch. No workload, cost or team capacity measurements were supplied. Workers request/CPU time, D1 rows read/written, DO calls and duration, and per-event queue and webhook attempts are the first cost inputs to measure.

## Checks performed

- Checked out the public revision above and inspected route adapters, controller composition, state transitions, storage, dependencies, background handlers, deployment manifests and existing fixture coverage. [SAML fixture suite][test] · [Database fixture suite][dbtest]
- Verified Cloudflare API and consistency semantics against the primary docs linked above. Runtime probe details follow in the linked [runtime evidence][runtime].
- The deployment is a projection. Qualification still needs an end-to-end compatible Worker, real IdPs, load evidence, an exact migration format and a production readiness review.

## Runtime evidence

Local component probe on macOS arm64, Node 26.9.0, Miniflare 5.20261118.0-beta/workerd, compatibility date `2026-11-18` with Node compatibility enabled. Installed upstream `npm/` production dependencies from its lockfile with install scripts disabled. Bundled temporary ESM Worker entry points with esbuild, Node built-ins, and a `createRequire` bridge for bundled CommonJS. Used a fresh synthetic RSA certificate and loopback only.

| Check | Observed result | What it establishes |
| --- | --- | --- |
| Stock entry point import | Startup failed at `app-root-path` via TypeORM because `__dirname` was unavailable in this ESM bundle. About 16.85 MB source and 3.11 MB gzip in this build. | The eager import graph includes the Node SQL stack even before a caller selects an injected driver. These sizes describe the probe build. A Wrangler or vinext production build needs its own measurements. |
| Upstream dynamic loader | Calling `dynamicImport('jose')` failed with `EvalError: Code generation from strings disallowed for this context`. | Replace this helper in the Worker dependency graph with analyzable imports. [Loader source][loader] |
| Static protocol imports | Passed RS256 sign/verify with `jose` 6.2.3 and the S256 PKCE vector with `openid-client` 6.8.4. | Crypto primitives and those paths execute. OIDC discovery, provider HTTP, token redemption and upstream signing-key configuration remain untested. [Library manifest][library] |
| SAML primitives | Passed X.509 RSA public-key parsing, raw DEFLATE round-trip, IdP metadata parse and signing a synthetic SAML response then validating it through the upstream `extractSAMLResponseAttributes` helper. Uses `@boxyhq/saml20` 1.16.0. | Signed XML and claim extraction work for this fixture. Encrypted assertions, key rotation, browser journeys, other IdPs and hosted costs remain open. [Validation helper][saml-lib] |

For reproduction, create two temporary Worker entries at the pinned `npm/` path. Import `src/index` in a module that returns the controller factory type, to force evaluation of the unmodified graph. In the component entry use static imports of `jose`, `openid-client`, `@boxyhq/saml20`, `node:crypto` and `node:zlib`, plus upstream `dynamicImport` and `extractSAMLResponseAttributes`. Generate an ephemeral RSA X.509 key pair, use it with `createSAMLResponse` and validate the response against the matching audience and request ID. Run each bundle independently in Miniflare. Full Node-to-Worker parity remains a later gate.

### Other runtime changes established by source review

- Isolate the Worker entry from eagerly imported host drivers, file preloads, and per-process state. A custom driver only substitutes the selected database operations. Move telemetry scheduling, TTL sweeps and webhook/Google timers to named scheduled handlers or alarms. Upstream SQL reads rely on periodic cleanup for TTL, so access-time expiry is an explicit behavioral tightening. [Driver bootstrap][db] · [SQL storage][sql] · [Trace retention][traces] · [Google sync][google]
- Replace or qualify the custom OIDC transport. It uses Node HTTP and includes an Ory-internal Kubernetes route rewrite. Keep the public provider request path explicit and test any private Hydra backend separately. [OIDC provider transport][oidchttp] · [Workers Node HTTP][nodehttp]
- Make DirectorySync scope and callbacks request-local. The current Users/Groups request adapters assign tenant/product and callback on shared instances. Run concurrent cross-directory parity tests before inheriting controller reuse in a Worker. [Directory Users][scimuser] · [Directory Groups][scimgroup]
- Keep SAML signing/decryption key provisioning out of cold bootstrap. Check signing/encryption key format and stable public endpoints. Profile the portal independently for Pages Router, auth cookies, verification email, rewrites and assets. Treat Ory Enterprise profiles as a distinct licensed scope. [X.509 bootstrap][cert] · [Next.js guide][next] · [Enterprise scope][ee]

[polis]: https://github.com/ory/polis/tree/e13ed6541ec026dc37243f975b6d88be9488b687
[app]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/package.json#L89-L117
[docker]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/Dockerfile#L47-L99
[bootstrap]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/lib/jackson.ts#L15-L27
[helm]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/helm/jackson/templates/dep-helm.yaml#L108-L132
[health]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/pages/api/health.ts#L7-L19
[core]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/index.ts#L77-L183
[driver]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/typings.ts#L341-L364
[ssohandler]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/controller/sso-handler.ts#L242-L465
[samlcb]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/controller/oauth.ts#L661-L937
[oidccb]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/controller/oauth.ts#L940-L1160
[exchange]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/controller/oauth.ts#L1188-L1498
[oauth]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/controller/oauth.ts
[oidchttp]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/controller/oauth/oidc-client.ts#L9-L119
[defaults]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/db/defaultDb.ts#L3-L20
[conn]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/controller/api.ts
[cert]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/saml/x509.ts#L61-L104
[env]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/lib/env.ts#L30-L110
[store]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/db/store.ts#L15-L63
[db]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/db/db.ts
[sql]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/db/sql/sql.ts
[directory]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/directory-sync/index.ts#L23-L106
[scimuser]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/directory-sync/scim/DirectoryUsers.ts
[scimgroup]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/directory-sync/scim/DirectoryGroups.ts
[eventcallback]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/directory-sync/utils.ts#L72-L125
[batch]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/directory-sync/batch-events/queue.ts
[google]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/directory-sync/non-scim/index.ts#L63-L124
[rewrites]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/next.config.js#L38-L112
[ee]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/ee/ENTERPRISE.md
[test]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/test/sso/saml_idp_oauth.test.ts
[dbtest]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/test/db/db.test.ts
[do]: https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/
[alarms]: https://developers.cloudflare.com/durable-objects/api/alarms/
[dolimits]: https://developers.cloudflare.com/durable-objects/platform/limits/
[d1]: https://developers.cloudflare.com/d1/worker-api/d1-database/
[d1reads]: https://developers.cloudflare.com/d1/best-practices/read-replication/
[d1limits]: https://developers.cloudflare.com/d1/platform/limits/
[limits]: https://developers.cloudflare.com/workers/platform/limits/
[queues]: https://developers.cloudflare.com/queues/reference/delivery-guarantees/
[retry]: https://developers.cloudflare.com/queues/configuration/batching-retries/
[kv]: https://developers.cloudflare.com/kv/concepts/how-kv-works/
[r2]: https://developers.cloudflare.com/r2/reference/consistency/
[next]: https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/
[containers]: https://developers.cloudflare.com/containers/
[hyperdrive]: https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-drivers-and-libraries/
[seams]: ../diagrams/polis-cloudflare/production/index.md
[runtime]: #runtime-evidence
[mapi]: https://github.com/aRustyDev/MaPi/blob/ea267e9021dca23e70f0ae91efca83400f34975c/.agents/plans/mapi/ROADMAP.md
[dependencies]: https://github.com/aRustyDev/MaPi/blob/ea267e9021dca23e70f0ae91efca83400f34975c/.agents/plans/mapi/docs/workstream-dependencies.md
[loader]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/controller/utils.ts#L21-L24
[library]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/package.json#L43-L68
[saml-lib]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/saml/lib.ts#L6-L32
[traces]: https://github.com/ory/polis/blob/e13ed6541ec026dc37243f975b6d88be9488b687/npm/src/sso-traces/index.ts#L15-L25
[nodehttp]: https://developers.cloudflare.com/workers/runtime-apis/nodejs/http/
