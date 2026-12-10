# Keto Audit Delivery Worker specification

[Phase specifications and implementation roadmap](../../../../.agents/plans/keto/delivery/worker-specs.md)

**Status** · Proposed production design. **Visibility** · Private service binding or event trigger. **Name** · `mapi-keto-private-audit-delivery-<commit_hash>`.

[Service inventory](../../../diagrams/keto-cloudflare/worker-seams/index.md#svc-delivery) · [Per-operation flows](../../../diagrams/keto-cloudflare/worker-seams/flows.md) · [Evidence](../../../reports/keto/worker-seams.md)

[Service and event contracts](../service-contracts.md) · [Release and custody](../stateful-release.md) · [Observability](../observability.md)

## Worker flow

~~~mermaid
stateDiagram-v2
 [*] --> Received: Queue delivery
 Received --> Lookup: validate scope and event
 Lookup --> Stored: write or verify digest
 Stored --> Confirmed: owner confirms export
 Confirmed --> Settled: ack
 Received --> Retry: malformed or unsupported event
 Lookup --> Retry: owner or sink unavailable
 Lookup --> Retry: quarantine digest mismatch
 Stored --> Retry: confirmation unavailable
 Retry --> Received: same event ID
 Retry --> DeadLetter: retry limit
 DeadLetter --> Received: approved redrive
~~~

## Service binding API and callers

~~~ts
interface AuditDelivery { queue(batch: MessageBatch<AuditEventV1>): Promise<void> }
~~~

Cloudflare Queues invokes this consumer. Project Authority's relay and approved Control redrive publish the same v1 reference. Validate the envelope before any lookup. For each message call `KETO_AUDIT_EXPORT.read` with its original reference, conditionally write or verify the returned bytes in `AUDIT_ARCHIVE`, then call `confirm` with that exact reference and digest. A verified matching duplicate follows the same confirmation path. Explicitly ack the individual message after confirmation. Mark each failed or malformed item for retry before returning from the handler. Bounded broker retries lead to the private DLQ. Preserve the unresolved owner record on digest mismatch, unknown version, retired epoch, unavailable export or sink failure. Configure a retry delay and max attempts per environment. [Settlement and redrive contract](../service-contracts.md#jobs-approvals-and-outbox-settlement)

## Wasm qualification

Keep reference resolution, conditional sink writes, confirmation, Queue/DLQ settlement and authorized redrive in the host (D01–D07). During K25–K27, measure D03 encoding and digest CPU separately from Owner lookup and R2 wait using the enrolled record-size distribution. Compare a Wasm encoder only if the host serializer and platform digest show a material cost. Require exact bytes, the same stable event ID and sink digest across releases, and idempotent confirmation after duplicate delivery or a lost reply before selecting a codec.

[Stage assessment](../wasm-assessment/index.md#audit-delivery) · [Production roadmap](../../../../.agents/plans/keto/delivery/implementation-roadmap.md#wasm-production)

## Expected dependencies

| Capability | Binding and requirement |
| --- | --- |
| Workers | KETO_AUDIT_EXPORT to Authority for exact export and completion. |
| Workflows | None. |
| Enqueue / dequeue | Consume AUDIT_EVENTS with per-message settlement and DLQ. Control owns approved redrive. |
| Durable Objects | None directly. |
| K2 Streams | None. |
| Secrets Store | Platform R2 binding needs no application secret. Separately encrypted artifacts need approved key custody. |
| Basin Pipelines, Streams or Sinks | None. |
| D1 SQLite | None. |
| MoQ Relay | None. |
| Workers KV | None. |
| Other | AUDIT_ARCHIVE private R2 using conditional write. Account-level Logpush to separate diagnostic R2. |

## Secrets, vars, config, domains and routes

Each environment records REPO=github.com/aRustyDev/mapi, COMMIT as the full source SHA, BRANCH, MAPI_ENV and RELEASE_ID. CI verifies artifact digest and actual bindings. The full SHA is used in the Worker name. Add `-staging` or `-dev-<slot>` within the function field for isolated targets in a shared account. Set workers_dev and preview_urls false.

Private in every environment with no domains or routes. Bind isolated queues and archive buckets for Stage and each Dev/Test slot. Configure accepted event versions, retry and DLQ policy, batch limits and scoped Authority. No direct Flagship binding. Retain readers throughout rollback and redrive.

## Stateful release, rollback and cleanup

Before first export, record the first covered owner audit or watermark. A populated private MVP owner has product audits without export references. Obtain a coverage decision for that history and reconcile a bounded backfill if included. Release each new outbox event only after the accepted owner transition is visible. [Archive activation task](../../../../.agents/plans/keto/delivery-roadmap/issue-tasks.md#task-k25)

Upgrade a consumer that reads all live event versions before enabling any new producer. Keep the queue and DLQ identities stable during a script replacement. Roll back only to a decoder that supports all outstanding versions. Prove one settlement across a lost confirmation and duplicate delivery. Retire a slot after independently checking unresolved outbox, broker backlog, DLQ, sink retention and redrive ownership. [Shared release, rollback and slot cleanup procedure](../stateful-release.md#promotion-rollback-and-cleanup)

## Observability and operational qualification

Trace export lookup, archive write and owner confirmation. Count broker attempts, completions and unresolved age separately. Healthy requires a scheduled synthetic delivery observed across the chain even while normal traffic is idle. Ready requires usable Authority export and R2. Keep unsettled messages retryable during dependency loss. Use the [signal schema and diagnostic queries](../observability.md#sig-diagnostics). The [archive and missing-data alerts](../observability.md#sig-archive) also apply to this script.

| Owner | Alert and proposed threshold | Diagnostic query | Runbook action | Staging test |
| --- | --- | --- | --- | --- |
| Audit delivery on-call | Any DLQ item, or oldest pending age >300 s for 10 consecutive minutes | Q3 `dlq_depth` and `oldest_pending_seconds` from broker and owner | Preserve outbox, correct failure and redrive approved original ID | Fail the sink through retry limit, restore and verify one immutable object and confirmed receipt. |
| Audit delivery on-call | Any sink mismatch or broker settlement observed without confirmation | Q1 `settlement_violation` from digest check and receipt reconciliation | Quarantine divergent object and hold settlement, then reconcile through Authority | Preload divergent synthetic bytes, verify no ack, and replay an early-ack fixture into the settlement detector. |

## Recovery, custody and data lifecycle

Track broker publication, archive write and owner-confirmed delivery separately. Reconcile retained outbox and object bytes before redrive or source retirement. A lost broker acknowledgment can redeliver a completed event. A sink digest conflict requires quarantine and retained evidence. [Acknowledgment barriers, custodians and retention](../stateful-release.md#acknowledgment-barriers) · [Restore age and held scopes](../stateful-release.md#maximum-restore-age-and-reopening)
