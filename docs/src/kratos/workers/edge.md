# Kratos Edge Worker specification

**Exposure** · Public. **Production Worker** · `mapi-kratos-public-edge-<commit_hash>`. **Status** · Proposed production contract based on MaPi `f382595459cedc4b289d1512dd964b4c812aaeb4` and Kratos OSS `v26.2.0`. Public HTTPS admission, release selection and browser responses.

[Seam inventory](../../../diagrams/kratos-cloudflare/flow-analysis/index.md) · [Data and bindings](../../../diagrams/kratos-cloudflare/flow-analysis/data-and-security.md) · [Flow evidence](../../../diagrams/kratos-cloudflare/flow-analysis/step-data.md)

[Shared service and event contracts](../service-contracts.md) · [Stateful release, recovery and cleanup](../stateful-release.md) · [Operational signal definitions](../observability.md)

[Wasm qualification · ingress and dispatch](../../../../.agents/plans/kratos/delivery/wasm-qualification.md#task-wasm-edge)

## Stage specifications

Architecture decisions · [Public ingress](../../../../.agents/plans/kratos/adrs/0001-public-edge-and-private-bindings.md) · [Project SQL authority](../../../../.agents/plans/kratos/adrs/0002-project-lanes-and-sql-authority.md) · [Release evidence](../../../../.agents/plans/kratos/adrs/0010-release-evidence-and-observability.md)

Binding progression · [Ingress and routing (B01–B03)](../../../../.agents/plans/kratos/delivery/roadmap/binding-matrix.md#b01)

The ingress contract starts in the PoC, runs inside private browser ingress in the prototype and private MVP, and first becomes a standalone **public Edge Worker in production**. Edge owns no persistent identity or session data. Enable [observability](#telemetry-and-observability) from the first Worker deployment. Binding IDs refer to the [target inventory](../../../diagrams/kratos-cloudflare/flow-analysis/data-and-security.md#bindings).

<a id="poc"></a>
### PoC

**Bindings and stores** · The stock browser fixture supplies HTTP requests and a disposable cookie jar. There is no Edge deployment, route registry or Flagship binding.

**Promotion gate** · Pin stock redirects, cookie attributes, CSRF and error responses for the admitted password journey. Preserve the native-flow observations as comparison fixtures. [PoC task](../../../../.agents/plans/kratos/delivery/tasks/poc.md#task-poc-edge) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/poc.html)

**Compatibility and rollback** · Use the pinned stock response, asset and cookie fixtures as the first wire contract. Re-run a candidate against those expectations. Roll back the test by restoring the fixture pins. There is no public route to switch. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-poc)

**Retirement** · Discard the fixture jar, synthetic identities and disposable stock endpoint after saving redacted expectations.

<a id="prototype"></a>
### Prototype

**Bindings and stores** · Private test ingress admits two exact origins using fixture scope/registry and owner bindings, pinned frontend assets and the browser adapter. These exercise the future B02 resolve and B03 forward paths.

**Promotion gate** · Reject a forged host, foreign flow, unsupported route or method and unsafe redirect. The correct origin still reaches its own adapter. [Prototype task](../../../../.agents/plans/kratos/delivery/tasks/prototype.md#task-prototype-edge) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/prototype.html)

**Compatibility and rollback** · Start a flow on the previous private ingress/assets and resume it through the candidate adapter on the same origin. Reject an incompatible target before forwarding. Restore the fixture pair and verify both origin mappings before removing the override. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-prototype)

**Retirement** · Remove fixture routes, caller overrides and synthetic mappings. Preserve the route matrix and asset digest.

<a id="mvp"></a>
### MVP

**Bindings and stores** · Use the pinned private ingress, assets and same-environment browser target for both 0006 lanes. Read the current scope from the authorized registry. B01 public traffic and Flagship cohort switching enter at production.

**Promotion gate** · 0007 compares responses, cookies and rejections on both origins and reads back the actual asset and serving versions. Verify restoration of the previous private composition. [MVP task](../../../../.agents/plans/kratos/delivery/tasks/mvp.md#task-mvp-edge) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/mvp.html)

**Compatibility and rollback** · On both hosted origins, compare the old and candidate private ingress against the chosen B02/B03 targets. Keep the previous assets and adapter available to active flows. After an ambiguous dispatch, read the original owner’s receipt before retrying. Verify the serving versions after switching back. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-mvp)

**Retirement** · Remove synthetic proxies, temporary test access and route overrides after independent serving-state readback. Retain the compatible private ingress and assets for active flows and rollback.

<a id="production"></a>
### Production

**Bindings and stores** · B01 HTTPS terminates at Edge. B02 resolves scope at Control and B03 forwards to Browser & Session. Bind environment-specific `FLAGS` and pinned `ASSETS`. Edge has no DB, DO or cookie-key binding.

**Promotion gate** · Rehearse allowlisted cohort selection, timeout after dispatch, and rollback against compatible assets and state. Open public traffic only after the production composition and cohort decision are approved. [Production task](../../../../.agents/plans/kratos/delivery/tasks/production.md#task-production-edge) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/production.html)

**Compatibility and rollback** · Before public admission, rehearse with the authorized private cohort. Pin the asset, adapter contract and route generation for each live flow. To withdraw the candidate, stop new assignments, verify both B02 callers resolve the current lane, and finish or expire existing flows on a compatible target. Retire their asset/binding pair only after the rollback window closes. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-production)

**Retirement** · Withdraw the rehearsal route/flag, verify the serving target and neighbor, then retire superseded ingress and assets after live flows and rollback references expire.

## Worker flow

Relevant flows are F01. This diagram presents the proposed boundary.

```mermaid
flowchart TD
 A["Browser or app request"] --> B{"Host, method and path allowed?"}
 B -->|"No"| X["Reject"]
 B -->|"Yes"| C["Resolve trusted scope and authorized cohort"]
 C --> D["Evaluate kratos.release and select fixed binding"]
 D --> E{"Current same-environment target?"}
 E -->|"Yes"| F["Forward bounded request to Browser"] --> G["Project response and cookies"]
 E -->|"No"| U["Use eligible baseline or return unavailable"]
```

Reject invalid scope or return unavailable when no approved target is reachable. Select a compatible baseline only before forwarding and within the same scope and generation. A timeout after dispatch of a password submit, handoff exchange or account mutation is ambiguous. Resolve the original operation at its owner or restart the flow under the browser contract. Never forward the mutation again to another release based solely on the timeout.

## Service binding API and callers

```ts
interface EdgeIngress {
  fetch(request: Request): Promise<Response>
}
```

Browser and app via B01 HTTPS. Synthetic probes use approved routes. No Queue or Workflow callers.

These signatures are proposed v1 contracts. The shared contract defines envelopes, typed failures, binding authority and compatibility. ScopeV1 identifies environment, org, project, origin, network/database, schema ID/version and authority generation. Derive it from verified routing or an authenticated operator and revalidate at each receiver. ReceiptV1 contains an opaque operation ID, version, outcome and generation. JobRefV1 contains a version and opaque ID within a trusted lane. Propagate a deadline. Use stable scoped idempotency keys for mutations. A timeout after dispatch is ambiguous and is reconciled against the original owner.

Keep v1 available throughout the longest outstanding flow, Queue, Workflow, retry and rollback window before retiring it. Reject unsupported versions as unavailable or quarantine broker delivery. Test mixed-version compatibility and schema rollback before promotion.

## Expected dependencies

| Capability | Binding and requirement |
| --- | --- |
| Workers | B02 ROUTES → Control Resolve; B03 BROWSER → Browser & Session Browser. |
| Workflows | None. |
| Enqueue / dequeue | None. |
| Durable Objects | None. |
| K2 Streams | None. |
| Secrets Store | None. Flagship is bound per environment. |
| Basin Pipelines, Streams, or Sinks | None. |
| D1 SQLite | None. |
| MoQ Relay | None. |
| Workers KV | None. |
| Other | FLAGS and pinned ASSETS. Logpush → R2 at account level. |

## Secrets, vars, config, domains and routes

Set `REPO=github.com/aRustyDev/mapi`, `COMMIT=<full build SHA>`, `BRANCH=<source ref>`, `MAPI_ENV`, `RELEASE_ID` and `VERSION_METADATA`. Role configuration includes DEFAULT_RELEASE_ID, ROUTE_PROFILE and approved release-to-binding registry. Bind only the listed role secrets. Resolve actual domains, account IDs, secret IDs and named custodians from the authorized environment inventory.

| Environment | Worker and routing |
| --- | --- |
| Production | `mapi-kratos-public-edge-<commit_hash>`. Approved canonical browser origin and allowlisted B01 routes. |
| Staging | `mapi-kratos-public-edge-staging-<commit_hash>`. Protected approved Stage origin with isolated Stage bindings. |
| Preview / Dev / Test | `mapi-kratos-public-edge-dev-<slot>-<commit_hash>`. Protected slot-specific test origin with synthetic state. |

Edge evaluates environment-specific `kratos.release` after authorizing the tester cohort. Resolve it to a fixed set of same-environment bindings and compatible contracts. Keep selection stable across a browser flow. Select an approved baseline or return unavailable when no target is eligible. Control owns writer admission and generation. Edge owns FLAGS evaluation. [Flagship binding](https://developers.cloudflare.com/flagship/binding/)

## Stateful release and rollback

Deploy and probe the candidate before switching a cohort. Retain the previous compatible Edge and assets until active flows expire. For production Edge, withdraw new Flagship assignments and verify the serving asset/adapter versions. Keep in-flight flows on compatible targets. Private MVP rolls back its pinned ingress composition. Record source SHA, artifact digest, Worker/version IDs, schema, bindings, namespaces, key versions, Queue/Workflow ownership and generation. Reconcile lost responses against their original owner. Retain the old compatible composition and its state dependencies through the rollback window. Persisted effects require a separate recovery and replay procedure.

## Staging, test and dev artifact cleanup

Remove the test selection and route, verify no active flow references the slot, retire its Worker and test assets. Read back environment and ownership before deletion. Remove release selection and ingress, quiesce triggers, reconcile in-flight operations, verify shared references, retire slot-owned resources and check absence. Retain independent receipts, checkpoints, keys and approved diagnostic evidence through their retention horizon.

## Telemetry and observability

Enable Workers Logs, Traces, Issues, version metadata and Logpush in every environment. Record sanitized structured outcomes with opaque correlation, environment, release, generation and duration. Initial production sampling is 100% structured outcome logs and 10% traces, while controlled Stage/Dev validation uses 100% traces. Sampled traces provide diagnostics. Owner receipts remain authoritative. Exclude passwords, cookies, codes, hashes, email addresses, raw request bodies, URLs and provider payloads from emitted logs, traces and Issues.

```jsonc
{
  "observability": {
    "enabled": true, "redact_query_string": true,
    "logs": { "enabled": true, "invocation_logs": false, "head_sampling_rate": 1 },
    "traces": { "enabled": true, "head_sampling_rate": 0.1 },
    "issues": { "enabled": true }
  },
  "version_metadata": { "binding": "VERSION_METADATA" },
  "logpush": true
}
```

Set Stage/Dev trace sampling to 1 for controlled checks. Account-level Logpush sends an allowlist of script/version, event time, outcome and reviewed structured logs from `workers_trace_events` to a private per-environment R2 bucket. The archive operator owns destination credentials, with no Worker bucket binding. Proposed diagnostic retention is 30 days production and 7 days Stage/Dev pending review. Verify paid entitlement, delivery and synthetic redaction. [Logpush](https://developers.cloudflare.com/workers/observability/logs/logpush/) · [Issues](https://developers.cloudflare.com/workers/observability/issues/)

**Signals** · route outcomes, release mismatch, downstream latency and denied origin. **Healthy** · handler and asset probe. **Ready** · compatible same-environment targets and active route.

| Alert and proposed threshold | Owner | Diagnostic query | Runbook action | Staging test |
| --- | --- | --- | --- | --- |
| `kratos-edge-availability` · dependency 5xx or timeout above 1% for 5 minutes with at least 100 calls, or three consecutive synthetic failures | Kratos Edge on-call, assigned in release record | Group request outcomes by environment, release and route over 5 minutes. | Inspect route and serving version, select the verified same-environment baseline. | Inject three synthetic downstream failures and verify alert, baseline selection and no cross-environment dispatch. |
| `kratos-edge-archive-gap` · No expected R2 record for 15 minutes during verified synthetic traffic | Observability on-call, assigned in release record | Compare script/version invocations with Logpush delivery status and latest R2 partition timestamp. | Check setting, job filter, destination credentials and delivery errors. Preserve owner receipts. | Suspend delivery under synthetic traffic, confirm alert, restore and verify redacted archive record. |

Stage verifies alert destination, diagnostic query, mitigation and clear condition before production adoption. Missing telemetry generates a separate alert. See the shared operational signal definitions.

## Recovery, custody and data lifecycle

Apply the [Control acknowledgment and custody matrix](control.md#recovery-journal-and-acknowledgment-matrix). Each record has an owner and approved recovery window. A supported restore requires a verified checkpoint, contiguous records and usable keys. Maximum restore age is measured coverage bounded by the oldest usable backup and shortest receipt, tombstone, checkpoint or key horizon. Pin the cutoff and sealed high-water mark in the release record. When evidence, keys or coverage are missing, keep the affected scope held and preserve neighboring scopes.

The proposed qualified primary-loss objective is zero lost acknowledged critical security changes with RTO at most 60 minutes from detection and fence to verified reopen. Provider, custody and objectives require independent approval and measured rehearsal. Rotate the session era and require fresh sign-in where restored sessions cannot be proven.

## Public route and response qualification

The admitted password profile includes the retained component's flow initialization, flow read, password submit, handoff exchange, application session and approved logout routes. Derive the exact method/path matrix from the pinned adapter before any public deployment. Unknown, unadvertised native or admin paths return 404. An unsupported method on an allowlisted path returns 405 where reachable. Validate original host, origin, browser CSRF and project scope. Do not forward caller-provided internal routing headers or upstream redirect destinations. Protect cookies with the approved host-only Secure, HttpOnly and SameSite attributes and use no-store on identity and session responses. The recovery and verification profile requires its separate approved activation and enumeration matrix. [Browser profile](../../../diagrams/kratos-cloudflare/flow-analysis/step-data.md#f02)
