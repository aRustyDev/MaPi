# Kratos Live Session Reader Worker specification

**Exposure** · Private. **Production Worker** · `mapi-kratos-private-live-session-reader-<commit_hash>`. **Status** · Proposed production contract based on MaPi `f382595459cedc4b289d1512dd964b4c812aaeb4` and Kratos OSS `v26.2.0`. Provide an optional scoped, execute-only session proof matched to the pinned stock WhoAmI policy.

[Seam inventory](../../../diagrams/kratos-cloudflare/flow-analysis/index.md) · [Data and bindings](../../../diagrams/kratos-cloudflare/flow-analysis/data-and-security.md) · [Flow evidence](../../../diagrams/kratos-cloudflare/flow-analysis/step-data.md)

[Shared service and event contracts](../service-contracts.md) · [Stateful release, recovery and cleanup](../stateful-release.md) · [Operational signal definitions](../observability.md)

[Wasm qualification · conditional Reader comparison with stock WhoAmI](../../../../.agents/plans/kratos/delivery/wasm-qualification.md#task-wasm-reader)

## Stage specifications

Architecture decisions · [Optional Reader](../../../../.agents/plans/kratos/adrs/0006-optional-live-session-reader.md) · [Restore and cutover](../../../../.agents/plans/kratos/adrs/0009-held-restore-and-one-writer-cutover.md)

Binding progression · [Reader call, primary routine and caller-side cookie digest (B23/B24/B29)](../../../../.agents/plans/kratos/delivery/roadmap/binding-matrix.md#reader)

The Reader is **optional at every stage**. Its earliest independent Worker is a private prototype candidate for parity testing. Its first hosted use can be an MVP capacity trial. A project can reach production on stock WhoAmI without deploying the Reader. Enable [observability](#telemetry-and-observability) from the first Worker deployment. Binding IDs refer to the [target inventory](../../../diagrams/kratos-cloudflare/flow-analysis/data-and-security.md#bindings).

<a id="poc"></a>
### PoC

**Bindings and stores** · Use Engine/stock WhoAmI and its disposable primary as the oracle. The PoC has no Reader deployment, Reader SQL role, B23, B24 or B29.

**Promotion gate** · Record valid, revoked, expired and unavailable outcomes for the pinned session policy and a healthy neighbor. [PoC task](../../../../.agents/plans/kratos/delivery/tasks/poc.md#task-poc-live-session-reader) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/poc.html)

**Compatibility and rollback** · Keep the pinned stock WhoAmI outcomes as the rollback oracle. Expire the captured fixture sessions and cookies after comparison. The PoC needs no Reader, routine or digest-key deployment. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-poc)

**Retirement** · Remove synthetic sessions and test cookies after recording redacted comparisons. Keep the oracle fixture.

<a id="prototype"></a>
### Prototype

**Bindings and stores** · If investigated, Browser & Session obtains a verified cookie digest from the separate B29 verifier and calls B23 with scoped IDs and digest. Reader uses a test B24 execute-only routine on the current PostgreSQL primary. Cookie keys stay with the verifier. Reader owns no session store.

**Promotion gate** · Compare stock and Reader outcomes for rotated cookies, revoke, disable, foreign scope, stronger assurance and primary failure. Only an explicitly unsupported proof can fall back to stock. [Prototype task](../../../../.agents/plans/kratos/delivery/tasks/prototype.md#task-prototype-live-session-reader) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/prototype.html)

**Compatibility and rollback** · If trialed locally, cross the caller and B23 response versions with the B29 key profile and B24 routine pinned. An unsupported wire version fails closed. Only the explicit unsupported-proof result on a supported contract permits per-call stock fallback. Re-select stock before removing trial grants. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-prototype)

**Retirement** · Retire fixture sessions and temporary keys. If the investigation ends, restore stock selection and remove trial-only routines/grants after checking their callers.

<a id="mvp"></a>
### MVP

**Bindings and stores** · Default both lanes to stock WhoAmI. A selected private trial pins B23, the caller’s B29 key ring/profile, and B24 cache-disabled Hyperdrive with a restricted DB role, exact primary schema, assurance policy and routine version.

**Promotion gate** · Prove parity and rollback on the actual hosted candidate before counting its 45-second 0010 preflight. A passing preflight unlocks the same-profile 0011 run. If omitted, qualify capacity using stock. [MVP task](../../../../.agents/plans/kratos/delivery/tasks/mvp.md#task-mvp-live-session-reader) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/mvp.html)

**Compatibility and rollback** · If selected, compare old and candidate callers with the pinned digest key order, routine, execute-only role, schema and assurance policy on both primaries. Rehearse an explicit switch back to stock and read back the generation, revoked target and healthy neighbor. A stock-only candidate uses the stock baseline. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-mvp)

**Retirement** · For a rejected trial, select stock, read back both serving lanes, confirm target denial and neighbor success, then retire unused slot bindings, grants and routine versions outside rollback.

<a id="production"></a>
### Production

**Bindings and stores** · Only approved profiles bind B23/B24 and caller-side B29. The Reader remains private and execute-only. Browser & Session retains its final fence and access to stock WhoAmI for the approved fallback.

**Promotion gate** · Requalify cookie, schema and policy parity against current primary after restore or transfer. A stale generation, denied proof or unavailable dependency closes authorization. Qualify a deliberate rollback to stock separately from per-call fallback. [Production task](../../../../.agents/plans/kratos/delivery/tasks/production.md#task-production-live-session-reader) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/production.html)

**Compatibility and rollback** · After transfer or restore, requalify the complete B29/B23/B24 profile on the current primary. If versions diverge, deny per-call access and select stock only as a separately verified configuration change. Retire the trial routine, grants and verifier key versions only after all active and rollback callers release them and their custodians confirm retention. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-production)

**Retirement** · Drain calls to the old profile, verify stock or the replacement at the serving generation, then revoke unreferenced SQL grants, bindings and key versions with their owners after the rollback window.

## Worker flow

Relevant flows are F04, F06. This diagram presents the proposed boundary.

```mermaid
flowchart TD
 A["Scoped session tuple and verified digest"] --> B{"Pinned profile and scope match?"}
 B -->|"No"| U["Unavailable"]
 B -->|"Yes"| C["Execute approved routine on current primary"]
 C --> D{"Proof result"}
 D -->|"Active and unexpired"| E["Return active with expiry"]
 D -->|"Unauthenticated"| F["Return unauthenticated"]
 D -->|"Explicit unsupported proof"| G["Return fallback"]
 D -->|"Dependency failure"| U
```

Return deny or unavailable as appropriate. Only explicitly unsupported proof returns fallback for stock WhoAmI.

## Service binding API and callers

```ts
interface LiveSessionReader {
  read(scope: ScopeV1, tuple: SessionTupleV1): Promise<LiveProofV1>
}
```

Browser & Session calls B23 after an explicitly enabled compatible profile. No public, Queue or Workflow caller.

These signatures are proposed v1 contracts. The shared contract defines envelopes, typed failures, binding authority and compatibility. ScopeV1 identifies environment, org, project, origin, network/database, schema ID/version and authority generation. Derive it from verified routing or an authenticated operator and revalidate at each receiver. ReceiptV1 contains an opaque operation ID, version, outcome and generation. JobRefV1 contains a version and opaque ID within a trusted lane. Propagate a deadline. Use stable scoped idempotency keys for mutations. A timeout after dispatch is ambiguous and is reconciled against the original owner.

Keep v1 available throughout the longest outstanding flow, Queue, Workflow, retry and rollback window before retiring it. Reject unsupported versions as unavailable or quarantine broker delivery. Test mixed-version compatibility and schema rollback before promotion.

## Expected dependencies

| Capability | Binding and requirement |
| --- | --- |
| Workers | None. The current candidate uses a separately restricted cookie digest service called by Browser & Session. |
| Workflows | None. |
| Enqueue / dequeue | None. |
| Durable Objects | None. |
| K2 Streams | None. |
| Secrets Store | Cookie verification/digest key only in the separately scoped verifier. Browser & Session invokes that verifier and Reader receives the resulting digest and IDs. |
| Basin Pipelines, Streams, or Sinks | None. |
| D1 SQLite | None. |
| MoQ Relay | None. |
| Workers KV | None. |
| Other | B24 SESSION_READ_DB → cache-disabled Hyperdrive and execute-only primary routine. Logpush → R2 account level. |

## Secrets, vars, config, domains and routes

Set `REPO=github.com/aRustyDev/mapi`, `COMMIT=<full build SHA>`, `BRANCH=<source ref>`, `MAPI_ENV`, `RELEASE_ID` and `VERSION_METADATA`. Role configuration includes Exact policy, schema, AAL and routine versions, database lane and profile enablement. Bind only the listed role secrets. Resolve actual domains, account IDs, secret IDs and named custodians from the authorized environment inventory.

| Environment | Worker and routing |
| --- | --- |
| Production | `mapi-kratos-private-live-session-reader-<commit_hash>`. Private binding only. No route, public domain, workers.dev or preview URL. |
| Staging | `mapi-kratos-private-live-session-reader-staging-<commit_hash>`. Private binding and isolated Stage state. |
| Preview / Dev / Test | `mapi-kratos-private-live-session-reader-dev-<slot>-<commit_hash>`. Private binding and synthetic slot state. |

Edge evaluates environment-specific `kratos.release` after authorizing the tester cohort. Resolve it to a fixed set of same-environment bindings and compatible contracts. Keep selection stable across a browser flow. Select an approved baseline or return unavailable when no target is eligible. Control owns writer admission and generation. This Worker receives the trusted selected binding and holds no direct Flagship binding. [Flagship binding](https://developers.cloudflare.com/flagship/binding/)

## Stateful release and rollback

Select and verify the stock composition on both lanes, drain outstanding Reader calls, then deploy and verify the routine grants and policy pin for a trial. Re-enable only after comparison with stock WhoAmI. Record source SHA, artifact digest, Worker/version IDs, schema, bindings, namespaces, key versions, Queue/Workflow ownership and generation. Reconcile lost responses against their original owner. Retain the old compatible composition and its state dependencies through the rollback window. Persisted effects require a separate recovery and replay procedure.

## Staging, test and dev artifact cleanup

Disable test profile, detach binding, remove synthetic routine/grants and dedicated Hyperdrive after verifying no shared lane references them. Read back environment and ownership before deletion. Remove release selection and ingress, quiesce triggers, reconcile in-flight operations, verify shared references, retire slot-owned resources and check absence. Retain independent receipts, checkpoints, keys and approved diagnostic evidence through their retention horizon.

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

**Signals** · proof outcome, explicit fallback, profile mismatch, SQL latency and unavailable rate. **Healthy** · synthetic digest and SQL routine probes. **Ready** · exact policy and schema with current primary and execute-only grant.

| Alert and proposed threshold | Owner | Diagnostic query | Runbook action | Staging test |
| --- | --- | --- | --- | --- |
| `kratos-live-session-reader-availability` · any profile mismatch or three consecutive synthetic proof failures | Kratos Live Session Reader on-call, assigned in release record | Filter by profile, schema and outcome, compare fallback and unavailable counts. | Disable reader profile and verify stock WhoAmI on the scoped Browser path. | Change synthetic AAL profile and disconnect reader. Verify mismatch alert, denial on outage and fallback only for unsupported proof. |
| `kratos-live-session-reader-archive-gap` · No expected R2 record for 15 minutes during verified synthetic traffic | Observability on-call, assigned in release record | Compare script/version invocations with Logpush delivery status and latest R2 partition timestamp. | Check setting, job filter, destination credentials and delivery errors. Preserve owner receipts. | Suspend delivery under synthetic traffic, confirm alert, restore and verify redacted archive record. |

Stage verifies alert destination, diagnostic query, mitigation and clear condition before production adoption. Missing telemetry generates a separate alert. See the shared operational signal definitions.

## Recovery, custody and data lifecycle

Apply the [Control acknowledgment and custody matrix](control.md#recovery-journal-and-acknowledgment-matrix). Each record has an owner and approved recovery window. A supported restore requires a verified checkpoint, contiguous records and usable keys. Maximum restore age is measured coverage bounded by the oldest usable backup and shortest receipt, tombstone, checkpoint or key horizon. Pin the cutoff and sealed high-water mark in the release record. When evidence, keys or coverage are missing, keep the affected scope held and preserve neighboring scopes.

The proposed qualified primary-loss objective is zero lost acknowledged critical security changes with RTO at most 60 minutes from detection and fence to verified reopen. Provider, custody and objectives require independent approval and measured rehearsal. Rotate the session era and require fresh sign-in where restored sessions cannot be proven.

## Reader compatibility qualification

For a selected profile, the release record names the B29 deployment owner and key custodian and pins the caller grant, key overlap and stock rollback target. Exercise B29 rotation and unavailability with the exact B23/B24 binding set before preflight. [Stage 0010 acceptance](../../../../.agents/plans/kratos/phase/0010-capacity-readiness/spec.md#observable-behavior)

Keep this profile off until its exact schema, query routine, SQL grants, cookie verifier key order and required AAL match the active Engine. The caller obtains a verified cookie digest from the separately scoped verifier. The Reader queries only the current primary with cache disabled and returns active with expiry, unauthenticated, explicit unsupported fallback, or unavailable. A missing grant, changed profile, SQL failure or timeout returns unavailable and cannot authorize. After an active result the caller still rechecks its local binding and expiry. Compare the same synthetic sessions with stock WhoAmI, including disabled identity, revoked and expired sessions, foreign scopes, policy mismatch and backend outage.
