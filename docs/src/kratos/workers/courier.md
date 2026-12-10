# Kratos Courier Worker specification

**Exposure** · Private. **Production Worker** · `mapi-kratos-private-courier-<commit_hash>`. **Status** · Proposed production contract based on MaPi `f382595459cedc4b289d1512dd964b4c812aaeb4` and Kratos OSS `v26.2.0`. Sweep canonical jobs, enqueue opaque wakeups, claim fenced leases and deliver through an approved provider.

[Seam inventory](../../../diagrams/kratos-cloudflare/flow-analysis/index.md) · [Data and bindings](../../../diagrams/kratos-cloudflare/flow-analysis/data-and-security.md) · [Flow evidence](../../../diagrams/kratos-cloudflare/flow-analysis/step-data.md)

[Shared service and event contracts](../service-contracts.md) · [Stateful release, recovery and cleanup](../stateful-release.md) · [Operational signal definitions](../observability.md)

[Wasm qualification · sweep, dispatch and settlement](../../../../.agents/plans/kratos/delivery/wasm-qualification.md#task-wasm-courier)

## Stage specifications

Architecture decisions · [Courier settlement](../../../../.agents/plans/kratos/adrs/0007-courier-leases-and-queue-settlement.md) · [Independent journal](../../../../.agents/plans/kratos/adrs/0008-independent-journal-and-replay-authority.md)

Binding progression · [Job ownership, scheduling, queues and sender (B13–B17)](../../../../.agents/plans/kratos/delivery/roadmap/binding-matrix.md#b13)

A **local private Courier relay Worker first exists in the prototype**. It uses a synthetic provider. The first proposed hosted sender is the private MVP Courier for approved projects and recipients. Enable [observability](#telemetry-and-observability) from the first Worker deployment. Binding IDs refer to the [target inventory](../../../diagrams/kratos-cloudflare/flow-analysis/data-and-security.md#bindings).

<a id="poc"></a>
### PoC

**Bindings and stores** · Observe the stock account operation and its queued SQL job using a disposable stock database and capture sink. There is no separate Courier Worker, Queue or external sender.

**Promotion gate** · Prove that an eligible operation leaves an owed job after commit and that a failed operation cannot produce an eligible send. [PoC task](../../../../.agents/plans/kratos/delivery/tasks/poc.md#task-poc-courier) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/poc.html)

**Compatibility and rollback** · Pin the stock SQL job shape and capture-sink result. Verify a rolled-back SQL transaction leaves no eligible job and a commit leaves exactly the owed job. Recreate the disposable database from its fixture after readback. Retain the oracle for a future consumer. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-poc)

**Retirement** · Retire the sink, synthetic recipients and test jobs after recording redacted job-state evidence.

<a id="prototype"></a>
### Prototype

**Bindings and stores** · The local relay scans disposable PostgreSQL through a scoped DB adapter. `COURIER_SWEEP` stores its bounded cursor in a SQLite DO (B14) and `COURIER_QUEUE` carries opaque job IDs (B15). Exercise B13 lease, dispatch and settlement semantics with a synthetic B17 provider.

**Promotion gate** · After 0003/0004, drop a wakeup, duplicate one and crash on each side of provider acceptance. The scan rediscovers eligible work, a stale lease cannot settle, and an ambiguous attempt is reconciled or parked. [Prototype task](../../../../.agents/plans/kratos/delivery/tasks/prototype.md#task-prototype-courier) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/prototype.html)

**Compatibility and rollback** · Feed a prior producer’s opaque wakeup to the candidate and a candidate wakeup in the supported format to the rollback consumer. Resume the B14 cursor after interruption. Quarantine an unsupported event without a provider call. Engine’s fixture job and dispatch state govern any eligible retry. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-prototype)

**Retirement** · Stop fixture producers, drain or park jobs, then remove slot-owned cursors, queues and sender fixtures. Retain the ambiguity cases.

<a id="mvp"></a>
### MVP

**Bindings and stores** · Qualify B13 to Engine for scan, claim, dispatch marker and settlement against authoritative SQL. Use B14, B15, B16 DLQ, Cron and an approved B17 provider with a scoped sender secret. Fence the stock sender for the lane before enabling egress. The first 0013 hosted rehearsal also requires a separate read-only provider credential for status checks while sending is disabled. [Rehearsal lookup policy](../../adrs/kratos/0007-courier-leases-and-queue-settlement.md#read-only-lookup-while-sending-is-disabled)

**Promotion gate** · 0013 needs the 0006 candidate, approved project, sender and synthetic recipient. Prove lease turnover, lookup by the original dispatch reference or durable parking, and controlled redrive with zero repeat provider submissions on an uncertain outcome. This evidence gates hosted 0014 invitation activation. [MVP task](../../../../.agents/plans/kratos/delivery/tasks/mvp.md#task-mvp-courier) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/mvp.html)

**Compatibility and rollback** · Before replacing the restricted DB adapter with B13, exercise old wakeups, a pre-switch lease and a lost B17 result through the new and rollback consumers. Stop the old sender, reconcile or park its dispatch reference, and read back one active sender. Retain the former adapter grant only for the verified rollback period and pending reconciliation. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-mvp)

**Retirement** · After the sender window, reconcile provider effects and DLQ entries, revoke test sender grants and remove isolated resources after readback. Retire the direct DB relay grant once B13 is verified and rollback has drained.

<a id="production"></a>
### Production

**Bindings and stores** · Keep B13–B17. Engine journals covered enqueue and terminal dispositions through Control. Operator redrive runs Control → Engine B12 and the next Courier sweep republishes an eligible ID. The consumer has no direct journal or writer binding.

**Promotion gate** · Crash after dispatch marking, provider acceptance and SQL settlement. Verify broker ack only after the required durable disposition and independent receipt. Restore an older job and park it when prior provider acceptance cannot be established. [Production task](../../../../.agents/plans/kratos/delivery/tasks/production.md#task-production-courier) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/production.html)

**Compatibility and rollback** · Switch and reverse one B15 consumer under hold using the same lane Queue, B14 cursor and DLQ inventory. Read candidate-written dispatch and settlement state at Engine and confirm the required journal receipt before broker acknowledgment. A prior consumer that cannot enforce this policy stays fenced. Retain DLQ decoders and provider lookup access for unresolved effects. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-production)

**Retirement** · Switch a single sender/consumer under hold. Drain old leases, reconcile or park DLQ/provider effects, and release old consumer credentials only when retries, retention and rollback permit.

## Worker flow

Delivery supports adopted F09 invitation activation as well as F11–F13. This diagram presents the proposed boundary.

```mermaid
flowchart TD
 A["Scheduled sweep"] --> B["Scan eligible IDs through Sweep DO"] --> C["Publish opaque IDs before cursor advance"]
 C --> D["Queue delivers"] --> E{"Claim current lease"}
 E -->|"Leased"| P["B13 checks policy and records dispatch before egress"]
 P -->|"Fresh send authority"| F["Send using the stable provider key"]
 P -->|"Prior dispatch or lost reply"| I
 F -->|"Accepted or terminal"| G["Commit and journal disposition"] --> H["Ack"]
 F -->|"Unknown"| I["Query provider or park for review"]
 E -->|"Busy or unavailable"| J["Retry"]
 E -->|"Confirmed settled receipt"| H
 J --> D
 I -->|"Known outcome or park"| G
```

Retry eligible jobs. Query provider or park uncertain sends. Stale leases cannot settle a newer claim. For the production journaled profile, Queue acknowledgment follows Engine confirmation of the independent journal receipt. An earlier pilot uses its approved durable settlement contract.

## Service binding API and callers

```ts
interface CourierEvents {
  scheduled(controller: ScheduledController): Promise<void>
  queue(batch: MessageBatch<JobRefV1>): Promise<void>
}
```

Cloudflare Cron invokes scheduled. B15 Queue invokes queue. Authorized operator redrive goes through Control and Engine.

These signatures are proposed v1 contracts. The shared contract defines envelopes, typed failures, binding authority and compatibility. ScopeV1 identifies environment, org, project, origin, network/database, schema ID/version and authority generation. Derive it from verified routing or an authenticated operator and revalidate at each receiver. ReceiptV1 contains an opaque operation ID, version, outcome and generation. JobRefV1 contains a version and opaque ID within a trusted lane. Propagate a deadline. Use stable scoped idempotency keys for mutations. A timeout after dispatch is ambiguous and is reconciled against the original owner.

Keep v1 available throughout the longest outstanding flow, Queue, Workflow, retry and rollback window before retiring it. Reject unsupported versions as unavailable or quarantine broker delivery. Test mixed-version compatibility and schema rollback before promotion.

## Expected dependencies

| Capability | Binding and requirement |
| --- | --- |
| Workers | B13 COURIER_JOBS → Engine scan, claim, leased payload read and settle. |
| Workflows | None. Control may reconcile an exact pending job. |
| Enqueue / dequeue | B15 COURIER_QUEUE producer and consumer carry versioned opaque job IDs. B16 DLQ receives exhausted deliveries. |
| Durable Objects | B14 COURIER_SWEEP SQLite DO keyed by trusted lane stores cursor. Advance after the broker accepts each wakeup page. |
| K2 Streams | None. |
| Secrets Store | Scoped sender credential in Secrets Store. For the first 0013 hosted rehearsal, bind a separate read-only credential for status metadata at the exact original dispatch reference. The provider must deny listing and content access with this credential, including while sending is disabled. Preserve provider and credential version references. |
| Basin Pipelines, Streams, or Sinks | None. |
| D1 SQLite | None. |
| MoQ Relay | None. |
| Workers KV | None. |
| Other | B17 approved email provider. Logpush → R2 account level. |

## Secrets, vars, config, domains and routes

Set `REPO=github.com/aRustyDev/mapi`, `COMMIT=<full build SHA>`, `BRANCH=<source ref>`, `MAPI_ENV`, `RELEASE_ID` and `VERSION_METADATA`. Role configuration includes Lane, schedule, page size, lease duration, retry/DLQ limits and sender policy. Bind only the listed role secrets. Resolve actual domains, account IDs, secret IDs and named custodians from the authorized environment inventory.

| Environment | Worker and routing |
| --- | --- |
| Production | `mapi-kratos-private-courier-<commit_hash>`. Private binding only. No route, public domain, workers.dev or preview URL. |
| Staging | `mapi-kratos-private-courier-staging-<commit_hash>`. Private binding and isolated Stage state. |
| Preview / Dev / Test | `mapi-kratos-private-courier-dev-<slot>-<commit_hash>`. Private binding and synthetic slot state. |

Edge evaluates environment-specific `kratos.release` after authorizing the tester cohort. Resolve it to a fixed set of same-environment bindings and compatible contracts. Keep selection stable across a browser flow. Select an approved baseline or return unavailable when no target is eligible. Control owns writer admission and generation. This Worker receives the trusted selected binding and holds no direct Flagship binding. [Flagship binding](https://developers.cloudflare.com/flagship/binding/)

## Stateful release and rollback

Pause claims, drain sends or park uncertain outcomes, verify queue schema, switch consumer and resume after checking cursor and generation. Record source SHA, artifact digest, Worker/version IDs, schema, bindings, namespaces, key versions, Queue/Workflow ownership and generation. Reconcile lost responses against their original owner. Retain the old compatible composition and its state dependencies through the rollback window. Persisted effects require a separate recovery and replay procedure.

## Staging, test and dev artifact cleanup

Pause synthetic producer and consumer, resolve leases and uncertain sends, inspect DLQ and cursor, then retire owned Queue, DLQ, sweep DO and sender credential. Read back environment and ownership before deletion. Remove release selection and ingress, quiesce triggers, reconcile in-flight operations, verify shared references, retire slot-owned resources and check absence. Retain independent receipts, checkpoints, keys and approved diagnostic evidence through their retention horizon.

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

**Signals** · oldest job age, sweep progress, retries, DLQ, lease conflicts and provider uncertainty. **Healthy** · schedule and Queue progress even when sending is paused. **Ready** · current generation, Engine lease and approved provider.

| Alert and proposed threshold | Owner | Diagnostic query | Runbook action | Staging test |
| --- | --- | --- | --- | --- |
| `kratos-courier-availability` · oldest eligible job over 5 minutes for 10 minutes, any DLQ message or uncertain provider outcome | Kratos Courier on-call, assigned in release record | Group job statuses by delivery class and oldest age, then inspect broker retry and exact lease. | Pause uncertain sends, inspect lease and provider receipt, reconcile the original job. | Inject duplicate wakeups, crash after dispatch marking, crash after provider acceptance before SQL settlement, expired lease and DLQ. Verify alert and no blind resend. |
| `kratos-courier-archive-gap` · No expected R2 record for 15 minutes during verified synthetic traffic | Observability on-call, assigned in release record | Compare script/version invocations with Logpush delivery status and latest R2 partition timestamp. | Check setting, job filter, destination credentials and delivery errors. Preserve owner receipts. | Suspend delivery under synthetic traffic, confirm alert, restore and verify redacted archive record. |

Stage verifies alert destination, diagnostic query, mitigation and clear condition before production adoption. Missing telemetry generates a separate alert. See the shared operational signal definitions.

## Recovery, custody and data lifecycle

Apply the [Control acknowledgment and custody matrix](control.md#recovery-journal-and-acknowledgment-matrix). Each record has an owner and approved recovery window. A supported restore requires a verified checkpoint, contiguous records and usable keys. Maximum restore age is measured coverage bounded by the oldest usable backup and shortest receipt, tombstone, checkpoint or key horizon. Pin the cutoff and sealed high-water mark in the release record. When evidence, keys or coverage are missing, keep the affected scope held and preserve neighboring scopes.

The proposed qualified primary-loss objective is zero lost acknowledged critical security changes with RTO at most 60 minutes from detection and fence to verified reopen. Provider, custody and objectives require independent approval and measured rehearsal. Rotate the session era and require fresh sign-in where restored sessions cannot be proven.

## Delivery settlement and dead-letter handling

Qualify the selected provider boundary for a pause before submission and a lost result after submission. Preserve the dispatch marker while either outcome is uncertain. Reconcile or park the original attempt before opening the job to a replacement sender. [Stage 0013 acceptance](../../../../.agents/plans/kratos/phase/0013-courier-delivery/SPEC.md#observable-behavior)

The scheduler scans the authority lane in bounded pages and advances the sweep cursor only after all page wakeups are accepted. A crash can publish an ID again. Claim validates scope, job eligibility and current generation, then returns a lease, busy, or a confirmed settled receipt. Only the fresh `send` result from B13 `beginDispatch` allows the initial provider call. Losing that result makes an attempt ambiguous even if the consumer died before sending. The next holder reconciles the same dispatch reference. Recheck lease and policy before reading the recipient and sending. Provider acceptance, provider delivery, Engine disposition and broker acknowledgment are separate facts.

On a provider timeout after possible acceptance, inspect the original provider idempotency key or status. If neither proves the outcome, park the job for an authorized operator and persist the disposition. Under the production journaled profile, obtain its independent journal receipt. Do not blindly resend. A stale lease never settles a newer attempt. Acknowledge after durable terminal/parked disposition or authoritative terminal no-op. The production journaled profile also requires its independent receipt. Retry active leases and recover lost wakeups by periodic sweep. For DLQ redrive, Control requests Engine Operator.redrive through B12. Engine checks the scoped job and generation and exposes eligible work to the next sweep. Courier publishes the same job ID. A job with uncertain provider outcome remains parked until reconciled. Quarantine malformed or incompatible envelopes. Ensure the stock courier watcher is stopped before this consumer takes sending authority.
