# Kratos Browser & Session Worker specification

**Exposure** · Private. **Production Worker** · `mapi-kratos-private-browser-session-<commit_hash>`. **Status** · Proposed production contract based on MaPi `f382595459cedc4b289d1512dd964b4c812aaeb4` and Kratos OSS `v26.2.0`. Own browser flow context, handoffs, session handles and release fences.

[Seam inventory](../../../diagrams/kratos-cloudflare/flow-analysis/index.md) · [Data and bindings](../../../diagrams/kratos-cloudflare/flow-analysis/data-and-security.md) · [Flow evidence](../../../diagrams/kratos-cloudflare/flow-analysis/step-data.md)

[Shared service and event contracts](../service-contracts.md) · [Stateful release, recovery and cleanup](../stateful-release.md) · [Operational signal definitions](../observability.md)

[Wasm qualification · flow init, resume and submit](../../../../.agents/plans/kratos/delivery/wasm-qualification.md#task-wasm-browser-flow) · [Handoff, WhoAmI and release fence](../../../../.agents/plans/kratos/delivery/wasm-qualification.md#task-wasm-session) · [Account journeys](../../../../.agents/plans/kratos/delivery/wasm-qualification.md#task-wasm-account)

## Stage specifications

Architecture decisions · [Browser and session state](../../../../.agents/plans/kratos/adrs/0004-browser-handoff-and-session-state.md) · [Revocation and reconciliation](../../../../.agents/plans/kratos/adrs/0005-session-revocation-and-control-workflows.md) · [Optional Reader](../../../../.agents/plans/kratos/adrs/0006-optional-live-session-reader.md)

Binding progression · [Route and browser state (B02–B05)](../../../../.agents/plans/kratos/delivery/roadmap/binding-matrix.md#b02) · [Live checks, lifecycle and Engine reads (B06–B08)](../../../../.agents/plans/kratos/delivery/roadmap/binding-matrix.md#b06) · [Optional Reader and digest (B23/B29)](../../../../.agents/plans/kratos/delivery/roadmap/binding-matrix.md#reader)

The first Browser & Session Worker is the **local private adapter in the prototype**. PoC browser calls run against stock or the Engine fixture. The MVP promotes the retained adapter into a private hosted composition. Enable [observability](#telemetry-and-observability) from the first Worker deployment. Binding IDs refer to the [target inventory](../../../diagrams/kratos-cloudflare/flow-analysis/data-and-security.md#bindings).

<a id="poc"></a>
### PoC

**Bindings and stores** · Stock and workerd fixtures own the disposable flow and session records. A test client holds the cookie jar. Browser DO and Session DO bindings are unnecessary here.

**Promotion gate** · Observe successful login, fresh WhoAmI, immediate denial after direct revoke and an unaffected second session. [PoC task](../../../../.agents/plans/kratos/delivery/tasks/poc.md#task-poc-browser-session) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/poc.html)

**Compatibility and rollback** · Save redacted stock response and cookie expectations for a future adapter. Replay the login and revoke case on the pinned fixture and confirm the first post-revoke read denies. Discard its jar at teardown. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-poc)

**Retirement** · Expire the synthetic sessions and cookie jars. Retain normalized responses and fixture pins.

<a id="prototype"></a>
### Prototype

**Bindings and stores** · Two private lane fixtures resolve owners and scope. The adapter uses Browser DO for scoped flow/nonce/jar state (B04), Session DO for continuations, handle digests and release fences (B05), and scoped Engine browser/owner reads (B08).

**Promotion gate** · 0004–0005 prove owner-before-password admission, CSRF, one-use exchange, fresh session reads and denial after revoke across both projects. A partial DO exchange must release no usable handle. [Prototype task](../../../../.agents/plans/kratos/delivery/tasks/prototype.md#task-prototype-browser-session) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/prototype.html)

**Compatibility and rollback** · With two local adapter versions or equivalent contract fixtures, open a flow on one and resume on the other. Read the existing Browser DO alias and protected jar, consume the Session DO continuation once, and repeat after reverting the adapter. An unreadable or partially consumed exchange releases no handle. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-prototype)

**Retirement** · Remove privileged local Admin and fake WhoAmI bindings, seeded identities and expired aliases. Keep denial cases in the regression suite.

<a id="mvp"></a>
### MVP

**Bindings and stores** · Pin private ingress, `ASSETS`, registry/scope bindings, B04/B05 namespaces, flow/session protection keys and the Engine/owner services. The split contracts expose B03 to ingress, B06 to Hydra and B07 to Control. Use stock WhoAmI unless the B29 digest and B23 Reader profile qualifies.

**Promotion gate** · With 0005 and 0006 pins, qualify two-origin browser behavior, the 0009 Hydra race with #133, and the adopted one-use invitation with its 0013 sender. Test targeted cleanup and the neighboring grant. [MVP task](../../../../.agents/plans/kratos/delivery/tasks/mvp.md#task-mvp-browser-session) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/mvp.html)

**Compatibility and rollback** · Start a flow and a pending close before switching private versions. With the same B04/B05 namespaces and key versions, prove the new owner can resume the flow and the prior compatible owner can still find the close after rollback. Check immediate denial and the healthy neighbor before retiring the old binding. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-mvp)

**Retirement** · Reconcile synthetic closes and grants before removing controllers, proxies and temporary access. Preserve live DO namespaces, encrypted jars, key versions and outstanding intents.

<a id="production"></a>
### Production

**Bindings and stores** · Edge calls B03, Hydra B06 and Control/reconciliation steps B07. Resolve current routing via B02, retain B04/B05 and B08 with the scoped key binding, and add B29 then B23 only for a retained Reader.

**Promotion gate** · Across transfer and reversal prove one-use exchange, oldest pending close rediscovery, immediate denial of old handles and a healthy neighbor. Confirm covered canonical issuance and revoke at Engine before the corresponding production acknowledgment. [Production task](../../../../.agents/plans/kratos/delivery/tasks/production.md#task-production-browser-session) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/production.html)

**Compatibility and rollback** · Under hold, prove the new and rollback class owners can read the same object identities, stored formats, epochs and outstanding intents. Read back a pre-switch close and deny the old handle after transfer and reversal. Retain keys and decoders while any surviving jar, fence or restore point needs them. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-production)

**Retirement** · Drain flows, pending closes and compatible callers before retiring old class owners. Verify namespace identity and retain keys, receipts and denial records through restore and rollback.

## Worker flow

The browser and session owner participates in F01–F12 and in fencing for F14–F15. This diagram presents the proposed boundary.

```mermaid
flowchart TD
 A["Scoped request"] --> B{"Browser operation"}
 B -->|"Start"| C["Create scoped flow alias"] --> Z["Return flow"]
 B -->|"Submit"| D["Verify nonce, owner and identity epoch"] --> E["Engine checks password and commits session"]
 E --> F["Verify live session and issue one-time continuation"] --> G["Exchange and release handle"]
 B -->|"Authenticate"| H["Resolve handle, read live authority and recheck fence"] --> I["Return safe status"]
 B -->|"Logout"| J["Atomically close fence and record intent"] --> K["Reconcile exact Kratos revoke and linked grant"]
 D -->|"Invalid or unavailable"| X["Deny or return unavailable"]
 E -->|"Ambiguous commit"| X
 H -->|"Inactive or unavailable"| X
 K -->|"Unknown"| L["Keep closed and pending"]
```

Deny invalid or expired state. Fail closed on unavailable authority or changed fence. Reconcile uncertain logout by original intent.

## Service binding API and callers

```ts
interface Browser {
  handle(scope: ScopeV1, request: Request): Promise<Response>
}

interface LiveCheck {
  check(scope: ScopeV1, session: SessionRefV1): Promise<LiveStatusV1>
}

interface Lifecycle {
  close(command: CloseV1): Promise<ReceiptV1>
  status(scope: ScopeV1, operationId: string): Promise<ReceiptV1>
  listIdentity(scope: ScopeV1, identityId: string, page: PageV1): Promise<SessionPageV1>
  rotate(scope: ScopeV1, generation: number): Promise<ReceiptV1>
  pendingCleanup(scope: ScopeV1, page: PageV1): Promise<ReplyV1<CleanupPageV1>>
  readCleanup(scope: ScopeV1, closeId: string, page: PageV1): Promise<ReplyV1<CleanupIntentV1>>
  settleCleanup(command: CleanupSettlementV1): Promise<ReplyV1<ReceiptV1>>
}
```

On B07, Control can page pending close IDs. Linked targets are paged under one mapping revision, and each target settles idempotently against its own grant receipt. Its reconciliation Workflow can read the exact intent and settle the original close after canonical revoke and any verified grant cleanup are confirmed. An unknown grant mapping stays pending. Settlement preserves the local fence. Keep upstream credentials in the owner and return only the scoped identifiers needed for reconciliation.

Edge invokes Browser B03, Hydra invokes LiveCheck B06, and authorized Control or its Workflows invoke Lifecycle B07. No Queue or public HTTP caller.

These signatures are proposed v1 contracts. The shared contract defines envelopes, typed failures, binding authority and compatibility. ScopeV1 identifies environment, org, project, origin, network/database, schema ID/version and authority generation. Derive it from verified routing or an authenticated operator and revalidate at each receiver. ReceiptV1 contains an opaque operation ID, version, outcome and generation. JobRefV1 contains a version and opaque ID within a trusted lane. Propagate a deadline. Use stable scoped idempotency keys for mutations. A timeout after dispatch is ambiguous and is reconciled against the original owner.

Keep v1 available throughout the longest outstanding flow, Queue, Workflow, retry and rollback window before retiring it. Reject unsupported versions as unavailable or quarantine broker delivery. Test mixed-version compatibility and schema rollback before promotion.

## Expected dependencies

| Capability | Binding and requirement |
| --- | --- |
| Workers | B02 ROUTES → Control; B08 KRATOS_BROWSER and KRATOS_OWNERS → Engine; B29 COOKIE_DIGEST → separate scoped cookie verification service, then B23 LIVE_SESSION_READER → optional Reader when that profile is enabled. |
| Workflows | None. Control starts reconciliation from durable intent. |
| Enqueue / dequeue | None. |
| Durable Objects | B04 Browser SQLite DO keyed by project stores flow alias, nonce, protected jar and expiry. B05 Session SQLite DO keyed by project stores handle/continuation digests, encrypted upstream jar, identity epoch and pending close intent. |
| K2 Streams | None. |
| Secrets Store | Scoped flow/session encryption key via Secrets Store, with retained key versions for stored state and recovery. |
| Basin Pipelines, Streams, or Sinks | None. |
| D1 SQLite | None. |
| MoQ Relay | None. |
| Workers KV | None. |
| Other | Logpush → R2 account level. |

## Secrets, vars, config, domains and routes

Set `REPO=github.com/aRustyDev/mapi`, `COMMIT=<full build SHA>`, `BRANCH=<source ref>`, `MAPI_ENV`, `RELEASE_ID` and `VERSION_METADATA`. Role configuration includes FLOW_TTL, HANDOFF_TTL, SESSION_READ_PROFILE, allowed origins and schema/profile versions. Bind only the listed role secrets. Resolve actual domains, account IDs, secret IDs and named custodians from the authorized environment inventory.

| Environment | Worker and routing |
| --- | --- |
| Production | `mapi-kratos-private-browser-session-<commit_hash>`. Private binding only. No route, public domain, workers.dev or preview URL. |
| Staging | `mapi-kratos-private-browser-session-staging-<commit_hash>`. Private binding and isolated Stage state. |
| Preview / Dev / Test | `mapi-kratos-private-browser-session-dev-<slot>-<commit_hash>`. Private binding and synthetic slot state. |

Edge evaluates environment-specific `kratos.release` after authorizing the tester cohort. Resolve it to a fixed set of same-environment bindings and compatible contracts. Keep selection stable across a browser flow. Select an approved baseline or return unavailable when no target is eligible. Control owns writer admission and generation. This Worker receives the trusted selected binding and holds no direct Flagship binding. [Flagship binding](https://developers.cloudflare.com/flagship/binding/)

## Stateful release and rollback

Hold the project, drain flows and reconcile pending handoffs and close intents. Transfer both DO classes with existing namespace IDs, schema and key versions. Verify generation and denial before reopening. Record source SHA, artifact digest, Worker/version IDs, schema, bindings, namespaces, key versions, Queue/Workflow ownership and generation. Reconcile lost responses against their original owner. Retain the old compatible composition and its state dependencies through the rollback window. Persisted effects require a separate recovery and replay procedure.

## Staging, test and dev artifact cleanup

Close the synthetic project, settle close intents, expire aliases and handles, and verify namespace ownership before retiring test DOs and keys. Read back environment and ownership before deletion. Remove release selection and ingress, quiesce triggers, reconcile in-flight operations, verify shared references, retire slot-owned resources and check absence. Retain independent receipts, checkpoints, keys and approved diagnostic evidence through their retention horizon.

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

**Signals** · flow outcomes, owner denial, WhoAmI latency, fence observations and pending close age. **Healthy** · Browser and Session DO probes. **Ready** · current scope, DO state and live Engine authority.

| Alert and proposed threshold | Owner | Diagnostic query | Runbook action | Staging test |
| --- | --- | --- | --- | --- |
| `kratos-browser-session-availability` · any stale release fence or three synthetic live-check failures | Kratos Browser & Session on-call, assigned in release record | Group fence outcomes and dependency failures by release and authority generation over 5 minutes. | Hold the scope, inspect the session intent and current primary, reconcile the exact session. | Revoke during paused release and inject unavailable Engine. Verify denial, alert and no usable handle. |
| `kratos-browser-session-archive-gap` · No expected R2 record for 15 minutes during verified synthetic traffic | Observability on-call, assigned in release record | Compare script/version invocations with Logpush delivery status and latest R2 partition timestamp. | Check setting, job filter, destination credentials and delivery errors. Preserve owner receipts. | Suspend delivery under synthetic traffic, confirm alert, restore and verify redacted archive record. |

Stage verifies alert destination, diagnostic query, mitigation and clear condition before production adoption. Missing telemetry generates a separate alert. See the shared operational signal definitions.

## Recovery, custody and data lifecycle

Apply the [Control acknowledgment and custody matrix](control.md#recovery-journal-and-acknowledgment-matrix). Each record has an owner and approved recovery window. A supported restore requires a verified checkpoint, contiguous records and usable keys. Maximum restore age is measured coverage bounded by the oldest usable backup and shortest receipt, tombstone, checkpoint or key horizon. Pin the cutoff and sealed high-water mark in the release record. When evidence, keys or coverage are missing, keep the affected scope held and preserve neighboring scopes.

The proposed qualified primary-loss objective is zero lost acknowledged critical security changes with RTO at most 60 minutes from detection and fence to verified reopen. Provider, custody and objectives require independent approval and measured rehearsal. Rotate the session era and require fresh sign-in where restored sessions cannot be proven.

## Session settlement and admission qualification

Use the [logout receipt matrix](../service-contracts.md#logout-and-revocation-receipts) to qualify app-local logout separately from direct revoke and Hydra managed logout. For an eligible reset under the separate-project profile, record the shared credential writer under test for Option 1 and prove the required sibling fences before accepting the reset row. [ADR 0014](../../../../.agents/plans/kratos/adrs/0014-sibling-project-password-reset.md)

Owner admission captures the identity epoch before submitting a password. On success, read fresh WhoAmI, match the scoped identity and epoch, and create a one-time continuation. Exchange validates the flow nonce and consumes the bound continuation once. Browser and Session DO changes are separate commits. A partially consumed handoff cannot issue a valid handle without both checks. A lost response requires re-observation or a fresh flow.

For a session read, distinguish inactive from authority unavailable and check the local fence after the fresh primary read. For a session inventory exclude the current session before pagination, verify every candidate live, and recheck the requester and identity epoch before release. A failed candidate due to unavailability aborts the page. Browser logout closes the local handle and commits scoped cleanup intent before calling the upstream owner. A pending outcome is not a confirmed upstream revoke. Under the production journaled profile, a direct operator revoke is acknowledged only after canonical commit and independent journal receipt. Earlier pilot candidates use their separately approved primary-commit acknowledgment contract. Hydra release and cleanup use exact trusted grant mappings and Hydra retains its own final release fence. Test concurrent logout, live reads, disabled/re-enabled identity, old continuation replay, foreign project, and an upstream revoke racing token release.
