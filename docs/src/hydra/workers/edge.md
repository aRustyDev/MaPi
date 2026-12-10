# Hydra Edge Worker specification

**Visibility** · Public HTTPS. **Production name** · `mapi-hydra-public-edge-<commit_hash>`.

Edge owns the public hostname, an exact route allowlist, release selection, and the pinned browser asset. Session supplies browser-derived identity. Issuer owns OAuth validation and durable results. [Public Edge flow](../../../diagrams/hydra-cloudflare/flow-analysis/flows/public-edge.md) · [Current route admission](../../../diagrams/hydra-cloudflare/flow-analysis/flows/request-routing.md) · [Architecture](../../../diagrams/hydra-cloudflare/flow-analysis/architecture.html#request-path)

[Target architecture](../README.md) · [Service and event contracts](../service-contracts.md) · [Stateful release and rollback](../stateful-release.md)

## Stage specifications

These stage contracts describe the role and its serving composition. Stage evidence is specific to the identified candidate and environment. All deployed Workers enable observability. [Stage dependencies](../../../../.agents/plans/hydra/phase/INDEX.md#stage-dependencies) · [Temporary work register](../../../../.agents/plans/hydra/delivery/transitional-work.md)

<a id="poc"></a>
### PoC

**Role and composition** · Local route fixture and synthetic RP call the pinned issuer using a fixed origin and a second issuer as the isolation control.

**Dependencies** · Synthetic clients, local issuer and disposable route configuration. The issuer SQLite DO owns OAuth state.

**Exit criteria** · Complete the S256 journey and reject a wrong issuer or redirect without releasing credentials. Record the fixture and candidate fingerprints.

**Temporary components and retirement** · Build owners exclude fixture routes, reset hooks and synthetic origins from the retained package. Preserve the local regression harness.

<a id="prototype"></a>
### Prototype

**Role and composition** · The public MaPi app performs the Edge role and calls the private Issuer. Session code in the app resolves the registered origin and owner. The app serves the pinned login asset.

**Dependencies** · Real Nextgen and project registry, private issuer binding, approved route allowlist and immutable SDK asset. H08 joins matching app and issuer bytes.

**Exit criteria** · H08 proves browser login and consent on the retained pair. H12–H14 verify Stage origins, binding identity, asset digest, negative routing and observability. The release and evidence owners qualify the manifest join. A changed module, binding, SDK, namespace or harness requires an affected rerun or a reviewed receipt with identical dependencies. Repeat the join at H16, H17/H18 and production handoff. [Release evidence qualification gate](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#gate-adr-0013)

**Temporary components and retirement** · The Stage operator retires bootstrap routes, temporary probe access and unused synthetic callbacks after verified activation and reconciliation of uncertain outcomes. Retain compatible assets while supported pages can use them.

<a id="mvp"></a>
### MVP

**Role and composition** · The public MaPi app exposes the approved signed profile and delegates live UserInfo and protocol responses to Issuer.

**Dependencies** · Matching H08 and approved H15 profile precede H16. H17 and H18 require the verified signed Stage pair and H14. The accepted scope is GET-only authorization and UserInfo, confidential Basic and mandatory S256. Public JWKS, including its alias, is no-store. The RP receives signing-purpose trust independently. See the [H16 entry checklist](../../../../.agents/plans/hydra/adrs/README.md#h16-entry-checklist).

**Exit criteria**

- **H16, local** · Capture redacted wire verdicts for the 17 frozen RC1 cases and the separate enrollment supplement on the same signed candidate. Cover discovery, canonical and alias token routes, the trusted authorization redirect, subject-only UserInfo, definitive denials and mandatory-read failures. [Issuer enrollment cases](issuer.md#h16-re-enrollment-checks)
- **H17, Stage** · Require H14, accepted H16, the verified signed Stage pair and named enrollment with issuer-specific trust. Run both pinned RPs against both origins, the full Config OP discovery plan per issuer and the product PKCE negatives for missing/plain challenges and a bad verifier. Basic OP remains outside the RC1 claim. [Accepted S256 coverage](../../adrs/hydra/0019-supplemental-s256-module.md)
- **H18, Stage** · Score the same pair. Join a redacted caller failure to detection, dispatch, receipt and acknowledgment at the ongoing on-call destination. Verify missed-ack escalation and per-role R2 intake. [Operations gate](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#gate-adr-0015)

**Temporary components and retirement** · The RP and Stage owners retire suite clients, synthetic callbacks and temporary access after scoring and any required repeat run. Retain an opaque candidate only for a documented compatible use.

<a id="production"></a>
### Production

**Role and composition** · The target public Edge dispatches through B02 Session and B03 Issuer and serves B08 assets. ADR 0006 approves the first standalone Edge routing change for a **Stage-only rehearsal**. Production exposure requires its own decision. [Accepted split decision](../../adrs/hydra/0006-worker-split-and-release-selection.md)

**Dependencies** · Pin baseline and candidate builds, same-environment bindings, writers, namespaces, routes and SDK digests. Edge, Session and Issuer owners attest the identities. Before enabling a changed binding, caller and receiver owners qualify supported versions, measured deadlines and original-ID reconciliation after a lost reply. The release operator reviews rollback pairs and reader retention. Flagship may select between qualified binding sets while their writers are admitted. [Private contract qualification gate](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#gate-adr-0016)

| Exit criteria by gate | Required evidence and decision |
| --- | --- |
| Stage-only rehearsal | Route an isolated synthetic cohort through standalone Edge to the existing Session and Issuer writers. Keep issuer alarm cleanup and scoped operator procedures. Run SDK-1 and the RC1 bearer profile on both paths. Open a login page before switching and complete the journey across switch and reversal using its pinned SDK digest. Verify canonical issuer URLs, redirect and cookie behavior, live UserInfo and post-revoke denial. Reverse after a scoped write and show the original writers retain it, a closed grant stays denied and its neighbor succeeds. Exercise flag outage, an unlisted target and loss of the eligible baseline. Record selection or hold and both writer identities after reversal. |
| Intermediate production cohort, before qualification | The **Hydra release reviewer and application owner jointly approve the exact cohort and its gate**. Record permitted routes and features, bindings and writers, deferred roles and their named operators, operating bounds, stop conditions, fallback and rollback. Stage evidence on its own confers no production authority. |
| Intermediate production cohort, before live traffic | Qualify the exact candidate and fallback against the public behavior and continuity checks above. Match H19 signer and H20 recovery receipts to the actual authorities. Prove alarm rediscovery after restart, bounded backlog, same-operation reconciliation after a lost reply and compatible readers for pending work across rollback. Attach redacted Logs, Traces, Issues, Logpush-to-R2 delivery and ongoing on-call acknowledgment for every deployed Worker. A writer or namespace change requires held H21 drain, transfer and reversal proof. The **release reviewer records pass or hold**. The **application owner separately authorizes live movement and any later reopening**. |
| Full five-Worker H21/W-004 handoff | Qualify H19/H20, single-writer RELEASE-1 in both directions, Jobs settlement and redrive (JOB-1), resumable operator Workflows (ADMIN-1) and operational evidence for all five roles. Run the old-command, delayed-alarm, queued-delivery and sleeping-checkpoint probes before handing off. |

[Intermediate production approval](../../adrs/hydra/0006-worker-split-and-release-selection.md#intermediate-production-cohort-gate) · [Production phase exit criteria](../../../../.agents/plans/hydra/phase/0700-production-handoff/spec.md#stage-rehearsal-and-production-authority)

**Temporary components and retirement** · The release operator retires old binding slots, SDK assets and Logpush selections after supported pages, rollback references and archive receipts are accounted for.

## Worker flow

```mermaid
flowchart TD
  inr(["Browser or RP sends HTTPS request"])
  route{"Host, method and path allowed?"}
  asset{"Immutable SDK URL in retained manifest?"}
  buildAssets["Fetch exact digest from ASSETS"]
  admit["Resolve authorized environment, cohort and release"]
  found{"Approved binding set available?"}
  owner["Resolve canonical project and generation through Session"]
  allowed{"Active route and matching project?"}
  protocol{"Admitted route family"}
  userinfo{"One well-formed bounded bearer?"}
  binding["Invoke Issuer Protocol for token, revoke or metadata"]
  browser["Invoke Session Browser"]
  out(["Return scoped response with correct cache policy"])
  reject(["Reject request or return unavailable"])
  inr --> route
  route -->|"No"| reject
  route -->|"Yes"| asset
  asset -->|"Yes"| buildAssets --> out
  asset -->|"Unknown asset path"| reject
  asset -->|"Application route"| admit --> found
  found -->|"No"| reject
  found -->|"Yes"| owner --> allowed
  allowed -->|"No"| reject
  allowed -->|"Yes"| protocol
  protocol -->|"Profiled GET userinfo"| userinfo
  userinfo -->|"Yes"| live["Call Issuer Protocol.userinfo"] --> out
  userinfo -->|"Malformed, absent or unsupported"| reject
  protocol -->|"Token, revoke or metadata"| binding --> out
  protocol -->|"Authorize or browser"| browser --> out
```

## Service binding API and callers

Edge exposes the platform `fetch` handler. It exports zero named business RPC entrypoints.

```ts
export interface EdgeIngress {
  fetch(request: Request): Promise<Response>
}
```

| Caller | Interface and scope |
| --- | --- |
| Browser and relying party | **B01** public HTTPS on the canonical issuer origin. The method and path determine which inputs and private operation are permitted. |
| Approved synthetic probe | Exact public metadata/authorize paths using enrolled test clients. Operator diagnostics stay in the platform or private Control surface. |
| Workers, Workflows and Queues | Zero expected service binding callers, Workflow triggers to this Worker, or Queue deliveries. |

Forward a bounded request built for the chosen named entrypoint. Strip caller-supplied internal identity and routing/version headers. Keep authorization, cookies, token bodies, and login inputs in transit only. Map downstream timeout to a safe protocol error. On a possibly committed operation, preserve the original result semantics and reconcile through its owner.

## Expected dependencies

| Capability | Binding and requirement |
| --- | --- |
| Workers | **B02** `SESSION_BROWSER` → Session `Browser.resolveRoute`, `Browser.handle`. **B03** `ISSUER_PROTOCOL` → Issuer `Protocol.token`, `Protocol.revoke`, `Protocol.userinfo`, `Protocol.metadata`. Each approved release slot binds explicitly to the named same-environment targets. |
| Workflows | None. |
| Enqueue / dequeue | None. |
| Durable Objects | None. Requests receive a minimized route scope from Session. |
| K2 Streams | None. |
| Secrets Store | None. Flagship and private service calls use platform bindings. Authenticated tester eligibility comes from verified identity and environment policy. |
| Basin Pipelines, Streams, or Sinks | None. The archive is delivered by Logpush. |
| D1 SQLite | None. |
| MoQ Relay | None. |
| Workers KV | None. Use an approved release registry and Session for current route truth. |
| Other | **B08** `ASSETS` for the pinned SDK. `FLAGS` for Flagship. Logpush → R2 at account level. |

## Secrets, vars, config, domains and routes

- **Vars** · `REPO`, `COMMIT`, `BRANCH`, `MAPI_ENV`, `RELEASE_ID`, `DEFAULT_RELEASE_ID`, `ROUTE_PROFILE`, and the environment's approved release-to-binding registry. Record actual serving Worker versions for synthetic verification. Follow the [shared release contract](../../../diagrams/hydra-cloudflare/flow-analysis/index.md#release-contract).
- **Flagship** · Bind `FLAGS` to the app for this environment. Evaluate `hydra.release` once per routed request using the authorized cohort and a stable opaque key. Reject an unlisted or ineligible selection. On evaluation failure, use the named, qualified same-environment baseline only while its writers are admitted. Otherwise hold the affected traffic. Pin the login page to its SDK digest and serve that immutable URL across switch and rollback. Each receiving service enforces cookie, issuer, environment, tenant and writer admission. [Flagship binding](https://developers.cloudflare.com/flagship/binding/) · [Release selection policy](../../adrs/hydra/0006-worker-split-and-release-selection.md#decision-outcome)
- **Secrets and config** · No app credentials. Disable `workers_dev` and `preview_urls`. Configure static assets with `run_worker_first` so asset requests reach the route guard and instrumentation. Apply the common observability fragment. Map only approved custom domains. Preserve issuer origin, client redirect and cookie behavior during Edge cutover.

| Environment | Domain and route target |
| --- | --- |
| Production | Approved canonical issuer origins, for example `auth.<prod-zone>`. Route to `mapi-hydra-public-edge-<commit_hash>`. |
| Preview (Dev/Test) | Protected custom test origin such as `<slot>.auth.dev.<test-zone>`. Route to `mapi-hydra-public-edge-dev-<slot>-<commit_hash>` with isolated companions, synthetic clients and suitable RP access. |
| Staging | Protected `auth.staging.<test-zone>` or approved synthetic project hostname. Route to `mapi-hydra-public-edge-staging-<commit_hash>`. |

For each registered project expose only the candidate's approved public OAuth suffixes under `/oauth/<projectId>`. These include authorize, token, revoke, profiled GET userinfo, discovery and JWKS plus their supported aliases. The browser surface includes `/phase0/login`, `/phase0/continue`, `/phase0/accept` and `/phase0/consent` under that prefix, the approved `/login`, `/logout`, `/app` methods, the pinned SDK asset, and the allowlisted Nextgen flow/exchange/session routes. Publish a method/path allowlist test from the source routes. Current Hydra ingress (local source: `worker/hydra-ingress.js#L11`) · [Official login proxy](../../../../worker/flow-proxy.js#L8)

## Public response contract

The signed bearer profile keeps the existing authorization-code and refresh token routes. Resolve the request's canonical issuer, project and current generation before calling B03. Edge relays the Issuer's signed access-token response over HTTPS with `Cache-Control: no-store`. Issuer owns credential issuance, signing policy and release decisions. A timeout leaves the original token attempt to issuer settlement.

For `GET /oauth/{projectId}/userinfo`, dispatch `Protocol.userinfo` through B03 on the same approved issuer binding as discovery and token exchange. Carry a single bounded `Authorization: Bearer …` header in request memory. The profile accepts the header as its sole credential source. Reject query or form credentials and ambiguous authorization headers at ingress. Derive the scope from the verified route and strip caller-supplied internal identity, policy and generation fields. Preserve the Issuer's response and Bearer challenge. Set `Cache-Control: no-store` on success, denial and dependency failure. Keep the bearer, response claims and raw request data out of telemetry.

For the accepted RC1 signed profile, reject an unknown or disabled route with empty `404`. For a recognized enabled path with the wrong method, return empty `405` with its `Allow` header. Preserve raw parameter multiplicity for Issuer validation on authorize/token and their aliases. [Accepted route and response table](../../adrs/hydra/0003-public-routes-and-error-responses.md)

| UserInfo condition, in decision order | Edge response (all no-store) |
| --- | --- |
| Query/body credential, duplicate or joined Authorization, empty bearer or header value over 8,192 bytes | Empty `400` with `WWW-Authenticate: Bearer error="invalid_request"`. Check presentation before interpreting the scheme. |
| Absent credential or one unsupported scheme | Empty `401` with `WWW-Authenticate: Bearer`. |
| Invalid JWT, mismatched stored scopes or definitive denial at any live gate | Empty `401` with `WWW-Authenticate: Bearer error="invalid_token"`. |
| A mandatory read cannot decide | Empty `503` without a challenge. |
| Otherwise valid and live through the final Issuer read, with no `openid` | Empty `403` with `WWW-Authenticate: Bearer error="insufficient_scope", scope="openid"`. |
| All checks pass | `200` JSON containing exactly `sub`. The RP compares it with the verified ID token subject. |

Use the aliases, malformed-request response, scope challenges and advertised fields frozen at H15/W-002. Publish `userinfo_endpoint` for the canonical HTTPS route only after that route and its bound Issuer pass the signed-profile fixtures on the same admitted composition. Keep the narrower Prototype route and metadata profile while that gate is open. [Userinfo implementation task](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-mvp-userinfo) · [H15 profile and qualification](../../../../.agents/plans/hydra/phase/0600-bearer-mvp/spec.md) · [OIDC UserInfo response](https://openid.net/specs/openid-connect-core-1_0.html#UserInfo) · [Bearer error responses](https://www.rfc-editor.org/rfc/rfc6750#section-3.1)

The selected login page references `/assets/hydra/<sha256>/login-sdk.js`. Its URL identifies exact bytes in a deployment allowlist. Every active Edge serves the union of digests referenced by still-supported pages, including during fallback and rollback. Verify digests at publication. Serve immutable cache headers for successful digest URLs and reject unknown digests. Do not evaluate Flagship a second time to fetch that asset. Pass SDK-1 and BEARER-1 before admitting the composition. [Acceptance fixtures](../service-contracts.md#compatibility-and-fixtures)

## Observability and detection

Use [shared Logs, Traces, Issues, and Logpush → R2](../../../diagrams/hydra-cloudflare/flow-analysis/index.md#observability-baseline) in all environments. Archive records select the deployed Edge script names. Maintain bounded `route_family`, `release_id`, `environment`, `outcome` and `reason` dimensions.

| Signal | Required evidence |
| --- | --- |
| <a id="sig-edge-trace"></a>Traces | Host/path admission, Flagship decision and fallback, Session resolution, chosen binding and response timing. Trace only route templates and opaque correlation. |
| <a id="sig-edge-log"></a>Logs and Issues | Emit `edge.request.completed` with selected approved release and bounded failure reason. Group sanitized unexpected route and dependency failures in Issues. Keep expected HTTP and OAuth denials as classified outcomes. |
| <a id="sig-edge-metrics"></a>Metrics | Requests by route and outcome, p50/p95/p99 duration, downstream timeouts, unavailable routes, approved flag fallback rate, and serving-release mismatches. Break out userinfo success, invalid bearer, insufficient scope and authority unavailable. Healthy is successful handler and asset probe. Ready requires the selected same-environment composition to pass canonical route, discovery and enabled profile probes. |
| <a id="gate-edge-alert"></a>Issue detection and release check | Proposed alert when dependency 5xx or timeout exceeds 1% over 5 minutes with at least 100 eligible calls, or after 3 consecutive approved synthetic failures. Investigate route and serving-version traces. Use the admitted baseline if eligible, otherwise hold traffic. Prove readiness on the canonical path. Any environment crossover or unapproved target selection requires immediate escalation. |
| <a id="gate-edge-archive"></a>Archive verification | Verify an admitted and denied synthetic request, including userinfo for the signed profile. Confirm the expected Edge script/version record in R2 and verify that query, cookie, bearer and response-claim sentinels are absent from Logs, Traces, Issues and archive output. |

### MVP caller delivery evidence

On the signed MVP pair, the public MaPi app serves the Edge role. `edge.request.completed` records the ingress handler’s outcome. The synthetic caller independently records HTTP status or transport failure, header checks, full-body RC1 verdict and elapsed time. Join those observations to the final Issuer receipt by a protected case reference. Keep case IDs out of metric labels and publish only redacted verdicts. [Telemetry contract](../../../../.agents/plans/hydra/docs/telemetry.md#issuer-and-caller-receipts)

- **I11 placement.** Record 12 ENROLL-04 results in the placement window. Native A and variant B each exercise code exchange, refresh and canonical GET UserInfo in both clear-first and decision-first order. With intact transport, clear first yields token 400 `invalid_grant` or empty UserInfo 401 with the Bearer `invalid_token` challenge. When Issuer decides first, verify the authorized 200 delivered after same-URI re-enrollment, including a subject-only body for GET. Issuer’s ordered readback establishes which decision preceded clear. [I11 paired cases](../wasm-experiments/i11-paired-placement.md#paired-enrollment-decision-orders)
- **H18 release.** Use only the 97 scheduled IDs from the selected pair’s separate #135 window for release counts and caller latency. Count one first discovery, 12 each of sequential discovery, JWKS and healthy refresh, then 20 mixed discovery/JWKS reads at each concurrency of 1, 2 and 4. Preserve failed, canceled and missing caller outcomes. If a refresh reply is lost after Issuer confirms release, keep the failed delivery, stop the chain and reconcile the original attempt. [H18 release score sheet](../h18-hosted-runtime/evidence-matrix.md#scored-workload)
