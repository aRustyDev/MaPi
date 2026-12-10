# Kratos Engine Worker specification

**Exposure** · Private. **Production Worker** · `mapi-kratos-private-engine-<commit_hash>`. **Status** · Proposed production contract based on MaPi `f382595459cedc4b289d1512dd964b4c812aaeb4` and Kratos OSS `v26.2.0`. Own Kratos identity, credentials, flows, sessions, receipts and courier job writes in PostgreSQL.

[Seam inventory](../../../diagrams/kratos-cloudflare/flow-analysis/index.md) · [Data and bindings](../../../diagrams/kratos-cloudflare/flow-analysis/data-and-security.md) · [Flow evidence](../../../diagrams/kratos-cloudflare/flow-analysis/step-data.md)

[Shared service and event contracts](../service-contracts.md) · [Stateful release, recovery and cleanup](../stateful-release.md) · [Operational signal definitions](../observability.md)

[Wasm qualification · Engine startup and bridge](../../../../.agents/plans/kratos/delivery/wasm-qualification.md#task-wasm-engine-host) · [Stock login](../../../../.agents/plans/kratos/delivery/wasm-qualification.md#task-wasm-login-write) · [Stock WhoAmI](../../../../.agents/plans/kratos/delivery/wasm-qualification.md#task-wasm-whoami) · [Replay codec](../../../../.agents/plans/kratos/delivery/wasm-qualification.md#task-wasm-replay)

## Stage specifications

Architecture decisions · [Project SQL authority](../../../../.agents/plans/kratos/adrs/0002-project-lanes-and-sql-authority.md) · [Native password verification](../../../../.agents/plans/kratos/adrs/0003-native-password-verifier.md) · [Courier settlement](../../../../.agents/plans/kratos/adrs/0007-courier-leases-and-queue-settlement.md) · [Independent journal](../../../../.agents/plans/kratos/adrs/0008-independent-journal-and-replay-authority.md) · [Restore and cutover](../../../../.agents/plans/kratos/adrs/0009-held-restore-and-one-writer-cutover.md)

Binding progression · [Browser and owner reads (B08)](../../../../.agents/plans/kratos/delivery/roadmap/binding-matrix.md#b08) · [Verifier (B09)](../../../../.agents/plans/kratos/delivery/roadmap/binding-matrix.md#b09) · [Authority and maintenance (B11/B12)](../../../../.agents/plans/kratos/delivery/roadmap/binding-matrix.md#b11) · [Jobs (B13)](../../../../.agents/plans/kratos/delivery/roadmap/binding-matrix.md#b13) · [Admission, append and replay (B25–B27)](../../../../.agents/plans/kratos/delivery/roadmap/binding-matrix.md#b25)

A **Go/Wasm Engine Worker first exists in the PoC**. The two PoC storage profiles are separate fixtures. The proposed hosted authority uses one scoped PostgreSQL lane and introduces the independent acknowledgment journal at production. Enable [observability](#telemetry-and-observability) from the first Worker deployment. Binding IDs refer to the [target inventory](../../../diagrams/kratos-cloudflare/flow-analysis/data-and-security.md#bindings).

<a id="poc"></a>
### PoC

**Bindings and stores** · The stock oracle is the comparison target. The PostgreSQL Worker binds `KRATOS_POSTGRES` via Hyperdrive, the SQLite variant binds `KRATOS_SQLITE` to its disposable DO, and both call `KRATOS_VERIFIER` (future B09).

**Promotion gate** · 0001–0002 compare stock behavior and encoded password costs. Interrupt before commit, verify zero usable session, retry and restart each profile. Record full package, startup and outstanding measurement probes. The bounded 0002 handoff can support 0006 with proven ownership while the remaining probes are tracked. [PoC task](../../../../.agents/plans/kratos/delivery/tasks/poc.md#task-poc-engine) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/poc.html)

**Compatibility and rollback** · Pin the Engine, B09 contract, native image and schema for each disposable backend separately. Lose a reply after a fixture commit and recover its original receipt on restart. Recreate an incompatible fixture from its pin. Carry the redacted case and format version forward. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-poc)

**Retirement** · Tear down disposable databases, namespaces, stock endpoints and test secrets after independent readback. Retain the backend differential and pinned build inputs.

<a id="prototype"></a>
### Prototype

**Bindings and stores** · Use verified owner/schema fixtures, scoped browser/owner calls (future B08), the private verifier (B09) and current PostgreSQL for identity, credentials, sessions and idempotency receipts (future B11). Test the ordered outbox on synthetic data.

**Promotion gate** · Reject a foreign owner, changed retry body and stale generation. Replaying the same operation yields the same receipt. Verify session/device writes share the required commit boundary. [Prototype task](../../../../.agents/plans/kratos/delivery/tasks/prototype.md#task-prototype-engine) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/prototype.html)

**Compatibility and rollback** · Exercise old browser/operator fixture calls against the candidate Engine and candidate callers against the previous fixture contract. Read a pre-change SQL receipt after the switch and a candidate-written receipt after rollback. An identical retry returns its original result. Changed input or a stale writer cannot commit. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-prototype)

**Retirement** · Remove seed and fault hooks and fixture DB grants. Retain the scope and interrupted-transaction cases.

<a id="mvp"></a>
### MVP

**Bindings and stores** · Pin 0006 private Engine, stable `KRATOS_SECRET`, B09 and cache-disabled B11 to each primary. Scope B08 browser/owner, B12 operator and B13 job operations to their callers. An existing dedicated read/relay adapter needs its own restricted role until that port is qualified. B25–B28 exercises use an isolated lane.

**Promotion gate** · Verify 0008 two-lane reads, canonical session checks, selected Courier settlement and typed origin failure. Pass 0010 preflight before 0011 sustained load. The pilot uses its approved primary-commit receipt policy. [MVP task](../../../../.agents/plans/kratos/delivery/tasks/mvp.md#task-mvp-engine) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/mvp.html)

**Compatibility and rollback** · Qualify the old and candidate Engine with both pinned primaries, current schema, protected keys and active B08/B09/B12/B13 clients. Apply a compatible schema expansion before emitting new data. Prove the rollback Engine can read and safely act on candidate-written rows and receipts. Otherwise keep the previous write format or hold the affected migration. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-mvp)

**Retirement** · Reconcile test mutations and jobs before removing load seeds, temporary SQL grants, fault origin and synthetic keys. Keep the serving database, compatible schema, secrets and rollback version.

<a id="production"></a>
### Production

**Bindings and stores** · Retain B08/B09/B11–B13. In one SQL transaction persist the mutation, receipt, sequence and encrypted outbox. Engine calls Control on B26 admission and B25 append. The recovery Workflow commands B12, and only the restoring Engine reads B27. B28 storage belongs to Control. Bind versioned Engine signing and encryption keys.

**Promotion gate** · On a held lane verify the initial checkpoint. Prove commit/append ambiguity, sealed idempotent replay, key recovery and continued denial after restore. W-009 plus qualified journal and loss topology unlock 0016, then 0017 reversal. [Production task](../../../../.agents/plans/kratos/delivery/tasks/production.md#task-production-engine) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/production.html)

**Compatibility and rollback** · For the journaled lane, a rollback writer must enforce B26 and the owner fence, append existing outboxes on B25, and preserve the stronger acknowledgment. Test old and new envelopes and receipt lookups across a held switch. The restoring Engine alone must replay retained formats through the seal. Keep required decoders and keys through the verified restore horizon. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-production)

**Retirement** · Fence the old writer and verify accepted changes in both directions before retiring it. Preserve recoverable keys, WAL/checkpoints, receipts, outbox evidence and tombstones through the supported restore horizon.

## Worker flow

Relevant flows include F02–F16. F14 uses the private maintenance path shown below.

```mermaid
flowchart TD
 A["Scoped operation"] --> B{"Operation class"}
 B -->|"Read"| C["Validate scope and read current primary"] --> D["Return scoped projection"]
 B -->|"Covered mutation"| E["Check admission and validate identity and policy"]
 E --> F["Verify or generate password when required"]
 F --> G["Commit mutation, receipt, sequence and encrypted outbox"]
 G --> H["Append contiguous record to independent journal"]
 H -->|"Confirmed"| I["Return acknowledged receipt"]
 H -->|"Uncertain"| J["Hold lane and reconcile original receipt"]
 G -->|"Unknown commit"| J
 B -->|"B12 recovery command"| K["Validate held operation, checkpoint and seal"]
 K --> L["Fetch bounded B27 page from Control"]
 L --> M["Verify, decrypt and apply with scoped SQL receipt"]
 M -->|"More records"| L
 M -->|"Seal reached"| N["Return operation receipt to Workflow"]
 L -->|"Gap or grant failure"| J
```

On SQL or journal ambiguity retain scope hold, read the owner receipt and retry the identical append. Never acknowledge a write missing journal confirmation.

## Service binding API and callers

```ts
interface Browser {
  handle(scope: ScopeV1, request: Request): Promise<Response>
}

interface OwnerRead {
  lookup(scope: ScopeV1, identifier: string): Promise<ReplyV1<OwnerV1 | null>>
}

interface Operator {
  mutate(command: IdentityCommandV1): Promise<ReceiptV1>
  read(query: IdentityQueryV1): Promise<IdentityPageV1>
  revoke(command: RevokeV1): Promise<ReceiptV1>
  redrive(command: RedriveV1): Promise<ReceiptV1>
}

interface CourierJobs {
  scan(scope: ScopeV1, cursor: string | null): Promise<JobPageV1>
  claim(scope: ScopeV1, job: JobRefV1): Promise<ReplyV1<ClaimV1>>
  beginDispatch(lease: LeaseV1): Promise<ReplyV1<DispatchV1>>
  readPayload(lease: LeaseV1): Promise<DeliveryPayloadV1>
  settle(result: DeliveryResultV1): Promise<ReceiptV1>
}

interface Maintenance {
  replay(command: ReplayCommandV1): Promise<ReplyV1<ReceiptV1>>
  status(scope: ScopeV1, operationId: string): Promise<ReceiptV1>
}
```

Courier uses B13 `beginDispatch` before egress. In one primary transaction, recheck sender eligibility and the live lease, record the dispatch marker, and grant a fresh send once. A subsequent call with an unresolved marker returns `reconcile`, including after a lease turnover. A `settled` claim must carry an applied owner receipt and, for a covered production outcome, verified journal confirmation. Busy or unavailable work stays retryable.

Browser & Session uses B08. Control uses B12 for scoped operator commands. Courier and Sweep DO use B13. Only the authorized recovery Workflow invokes B12 `Maintenance.replay`. Engine validates the command against the held recovery operation, calls Control through B27, verifies and applies the sealed range, and returns an operation receipt. A retry with the same command resumes from Engine's durable applied sequence. Workflow history contains only command metadata and receipts.

These signatures are proposed v1 contracts. The shared contract defines envelopes, typed failures, binding authority and compatibility. ScopeV1 identifies environment, org, project, origin, network/database, schema ID/version and authority generation. Derive it from verified routing or an authenticated operator and revalidate at each receiver. ReceiptV1 contains an opaque operation ID, version, outcome and generation. JobRefV1 contains a version and opaque ID within a trusted lane. Propagate a deadline. Use stable scoped idempotency keys for mutations. A timeout after dispatch is ambiguous and is reconciled against the original owner. The journaled profile also records session issuance, revoke, courier enqueue and terminal delivery disposition before their respective success acknowledgments.

Keep v1 available throughout the longest outstanding flow, Queue, Workflow, retry and rollback window before retiring it. Reject unsupported versions as unavailable or quarantine broker delivery. Test mixed-version compatibility and schema rollback before promotion.

## Expected dependencies

| Capability | Binding and requirement |
| --- | --- |
| Workers | B09 VERIFIER → Password Verifier; B25 RECOVERY_JOURNAL, B26 RECOVERY_ADMISSION and B27 JOURNAL_REPLAY → Control Journal. |
| Workflows | None. Control owns Workflow creation. |
| Enqueue / dequeue | None. Commit job before sweep publishes. |
| Durable Objects | None in the PostgreSQL authority profile. |
| K2 Streams | None. |
| Secrets Store | KRATOS_SECRET, Engine-only replay encryption/decryption keys and the journal-envelope signing key references. Independently held recovery key versions are recoverable by the authorized restoring Engine. PostgreSQL roles use Hyperdrive configuration. |
| Basin Pipelines, Streams, or Sinks | None. |
| D1 SQLite | None. |
| MoQ Relay | None. |
| Workers KV | None. |
| Other | B11 cache-disabled Hyperdrive → hostname-verified PostgreSQL primary. Logpush → R2 account level. |

## Secrets, vars, config, domains and routes

Set `REPO=github.com/aRustyDev/mapi`, `COMMIT=<full build SHA>`, `BRANCH=<source ref>`, `MAPI_ENV`, `RELEASE_ID` and `VERSION_METADATA`. Role configuration includes KRATOS_NETWORK, DATABASE_ID, schema and policy versions, writer generation and contract versions. Bind only the listed role secrets. Resolve actual domains, account IDs, secret IDs and named custodians from the authorized environment inventory.

| Environment | Worker and routing |
| --- | --- |
| Production | `mapi-kratos-private-engine-<commit_hash>`. Private binding only. No route, public domain, workers.dev or preview URL. |
| Staging | `mapi-kratos-private-engine-staging-<commit_hash>`. Private binding and isolated Stage state. |
| Preview / Dev / Test | `mapi-kratos-private-engine-dev-<slot>-<commit_hash>`. Private binding and synthetic slot state. |

Edge evaluates environment-specific `kratos.release` after authorizing the tester cohort. Resolve it to a fixed set of same-environment bindings and compatible contracts. Keep selection stable across a browser flow. Select an approved baseline or return unavailable when no target is eligible. Control owns writer admission and generation. This Worker receives the trusted selected binding and holds no direct Flagship binding. [Flagship binding](https://developers.cloudflare.com/flagship/binding/)

## Stateful release and rollback

Hold writes, settle pending SQL outbox and journal receipts, verify schema, keys and primary, deploy the compatible candidate, then verify one writer and obtain the separate reopen decision for a held authority. Record source SHA, artifact digest, Worker/version IDs, schema, bindings, namespaces, key versions, Queue/Workflow ownership and generation. Reconcile lost responses against their original owner. Retain the old compatible composition and its state dependencies through the rollback window. Persisted effects require a separate recovery and replay procedure.

## Staging, test and dev artifact cleanup

Stop synthetic writes, reconcile receipts and sender state, verify target DB and generation, remove slot-specific DB and Hyperdrive resources after retaining required evidence. Read back environment and ownership before deletion. Remove release selection and ingress, quiesce triggers, reconcile in-flight operations, verify shared references, retire slot-owned resources and check absence. Retain independent receipts, checkpoints, keys and approved diagnostic evidence through their retention horizon.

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

**Signals** · mutation and receipt outcomes, DB errors, journal append age, WhoAmI latency and runtime memory. **Healthy** · pinned reactor and schema probe. **Ready** · current primary, verifier, writer generation and independent journal.

| Alert and proposed threshold | Owner | Diagnostic query | Runbook action | Staging test |
| --- | --- | --- | --- | --- |
| `kratos-engine-availability` · committed identity write awaiting journal confirmation for over 2 minutes, or primary unavailable for 1 minute | Kratos Engine on-call, assigned in release record | Group pending outbox age and DB unavailable outcomes by lane and generation. | Hold scope, inspect original receipt and journal high-water mark, retry only the original append. | Fail journal append after synthetic password commit. Verify hold and no final success, then reconcile the same sequence. |
| `kratos-engine-archive-gap` · No expected R2 record for 15 minutes during verified synthetic traffic | Observability on-call, assigned in release record | Compare script/version invocations with Logpush delivery status and latest R2 partition timestamp. | Check setting, job filter, destination credentials and delivery errors. Preserve owner receipts. | Suspend delivery under synthetic traffic, confirm alert, restore and verify redacted archive record. |

Stage verifies alert destination, diagnostic query, mitigation and clear condition before production adoption. Missing telemetry generates a separate alert. See the shared operational signal definitions.

## Recovery, custody and data lifecycle

Apply the [Control acknowledgment and custody matrix](control.md#recovery-journal-and-acknowledgment-matrix). Each record has an owner and approved recovery window. A supported restore requires a verified checkpoint, contiguous records and usable keys. Maximum restore age is measured coverage bounded by the oldest usable backup and shortest receipt, tombstone, checkpoint or key horizon. Pin the cutoff and sealed high-water mark in the release record. When evidence, keys or coverage are missing, keep the affected scope held and preserve neighboring scopes.

The proposed qualified primary-loss objective is zero lost acknowledged critical security changes with RTO at most 60 minutes from detection and fence to verified reopen. Provider, custody and objectives require independent approval and measured rehearsal. Rotate the session era and require fresh sign-in where restored sessions cannot be proven.
