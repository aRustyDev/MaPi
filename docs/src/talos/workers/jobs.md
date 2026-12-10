# Talos Jobs Worker specification

**Visibility** · Private. **Status** · Proposed production design. **Production name** · `mapi-talos-private-jobs-<full_commit_hash>`.

Jobs receives the optional redacted audit export after Authority activation. The local lifecycle audit and independent recovery seal remain the durable sources for access-affecting acknowledgments. [Audit flow](../../../diagrams/talos-cloudflare/flow-analysis/flows/audit-export.md)

[Seam inventory](../../../diagrams/talos-cloudflare/flow-analysis/index.md#svc-jobs) · [Architecture](../../../diagrams/talos-cloudflare/flow-analysis/deployment.html) · [Data and security](../../../diagrams/talos-cloudflare/flow-analysis/data-and-security.md)

## Worker flow

```mermaid
flowchart TD
  A["Queue delivers batch"] --> B{"Check each event and canonical digest"}
  B -->|valid| C["Create scoped audit object conditionally"]
  C -->|created or exact duplicate| E["Acknowledge only this message"]
  C -->|unknown write| F["Retry same identity with bounded backoff"]
  C -->|different digest| G["Raise integrity alert and preserve evidence"]
  B -->|invalid or unsupported| H["Reject and use bounded retry to DLQ"]
  G --> H
  F -->|exhausted| I["Dead-letter Queue"]
  H --> I
  I --> J["Authorized operator reviews and redrives eligible events"]
  J --> A
  K["Audit operator compares activated outbox to sink"] -->|missing| L["Authority republishes original bytes"]
  L --> A
  K -->|matching digest| M["Authority records signed sink confirmation"]
```

## Service binding API and expected callers

```ts
interface TalosAuditConsumer {
  queue(batch: MessageBatch<AuditEventV1>): Promise<void>
}
```

Only the configured same-environment `AUDIT_EXPORT` Queue invokes Jobs. Authority is its only application producer. Jobs exposes no RPC and calls no Worker. The independent audit operator has separately scoped read/re-drive rights and the private Authority maintenance binding. Jobs cannot re-drive or attest its own output. [Authority event and maintenance API](authority.md#audit-event-v1)

Validate the closed v1 schema, then encode and hash according to the producer contract. The object key is `v1/<env>/<projectRef>/<eventId>.json` under `AUDIT_R2`. Environment comes from the trusted consumer binding. Conditional creation uses the canonical bytes. If the object exists, read and hash those bytes and verify its identity. An ETag alone cannot establish equality. Acknowledge each message individually on confirmed create or matching prior content. Independently retry transient failures and ambiguous writes. For an invalid event or conflicting digest, record a bounded reason and let the configured retry limit route that delivery to DLQ. Keep any existing object immutable. A mixed batch must acknowledge valid siblings.

**Reconciliation and broker expiry.** The audit operator periodically pages `TalosAuditMaintenance.expected` for activated, unconfirmed events older than the export lag budget in each enabled project. With a scoped sink read grant, compare actual bytes to expected digest. On match sign a scope-, key-, event- and digest-bound observation and call `reconcile` to record confirmation. On absence request requeue from Authority's retained canonical outbox, even after Queue or DLQ expiry. Persist scan cursor by project and restart safely from the last confirmed page. Never advance a retention watermark over an unresolved gap. Quarantine mismatches for security review. An operator can re-drive the original bytes after resolving cause and verifying scope. Mismatching stored evidence requires explicit incident disposition. No synchronous callback is involved in credential admission. [F10](../../../diagrams/talos-cloudflare/flow-analysis/flows/audit-export.md) · [Audit custody](../recovery-protocol.md#acknowledgment-custody-and-retention)

## Expected dependencies

| Capability | Binding and requirement |
| --- | --- |
| Workers | None called. Authority publishes events to the Queue. |
| Workflows | None. |
| Queue | Consumer of `AUDIT_EXPORT`; broker routes exhausted messages to `AUDIT_DLQ`. No consumer or producer privilege on DLQ in Jobs. |
| Durable Objects | None. Authority retains outbox and audit. |
| Secrets Store | None. |
| R2 | `AUDIT_R2`, private redacted audit projection bucket. |
| K2 Streams | None. |
| Basin Pipelines, Streams or Sinks | None. Logpush delivers diagnostics separately. |
| D1 SQLite | None. |
| MoQ Relay | None. |
| Worker KV | None. |
| Log archive | Account Logpush to R2. No Worker binding to the archive. |

## Environments, configuration and Flagship

| Environment | Worker name and exposure |
| --- | --- |
| Production | `mapi-talos-private-jobs-<full_commit_hash>`, private service or managed trigger, no HTTP domain or routes. |
| Preview Dev/Test | `mapi-talos-private-jobs-dev-<slot>-<full_commit_hash>`, synthetic isolated bindings and state, no HTTP domain or routes. |
| Staging | `mapi-talos-private-jobs-staging-<full_commit_hash>`, private bindings to approved synthetic resources, no HTTP domain or routes. |

Set `REPO`, `COMMIT`, `BRANCH`, `MAPI_ENV` and `RELEASE_ID` per environment. Pin the event codec, queue identity, retry budget, source/DLQ retention, export lag target and audit bucket prefix. Size the reconciliation interval below the 15-minute unconfirmed-event alert budget. This Worker has no direct `FLAGS` binding. Follow the [environment and Flagship contract](../stateful-release.md#environments-and-release-record).

## Observability and operational qualification

Enable Workers Logs, Traces, Issues, version metadata and Logpush to private R2 on every deployment. Apply the [sampling, redaction, TEL-1 heartbeat and TEL-2 archive criteria](../stateful-release.md#telemetry-and-alert-evaluation), including their owners and staging tests.

Trace delivery attempts, schema validation, R2 conditional write and settlement with opaque event correlation. Log bounded outcomes only. Measure oldest message age, retries, DLQ depth, write latency and missing delivery. Healthy is handler heartbeat or synthetic processing. Ready requires consumer attachment, accepted event version and writable audit sink. An idle consumer is not a failure.

| Alert and paging role | Fire condition and diagnostic | Action, staging test and clear |
| --- | --- | --- |
| JOB-1 · Jobs on-call | `gauge(dlq_depth) > 0`, oldest source message over 300 seconds for ten successive minute samples, or `gauge(oldest_unconfirmed_s) > 900`. Combine broker gauges with the audit reconciliation scan of activated expected rows. Zero outstanding rows means zero age. Inspect exact project/event under operator grant. | Compare expected object and digest, restore delivery or requeue identical bytes. In Stage, exhaust retries and separately expire a broker message before a sink write. Verify one object and confirmed outbox. Clear after disposition of DLQ items and three fresh samples below both age bounds. |
| JOB-2 · Jobs on-call | Three consecutive failed minute sink canaries, or sink write attempts in each of five minute buckets with zero successful/identical writes and at least one sink error in each. Read broker attempts and conditional-write outcomes grouped by release. | Restore sink grant, keep unconfirmed deliveries pending. In Stage, deny the test slot sink access for five minutes, restore it and verify duplicate settlement. Clear on `pass3` and a confirmed durable synthetic write. |
| JOB-3 · Jobs and Security on-call | Any `digest_conflict` from consumer or reconciler for the same scoped event ID. Compare expected and stored canonical digests under the audit grant. | Preserve both observations and block redrive for that ID. In Stage, deliver a conflicting fixture alongside a valid sibling. Verify sibling ack, immutable original and quarantine. Clear after incident disposition and three clean checks of the affected scope. |

## Stateful release and rollback

Pause the consumer, account for in-flight and dead-letter deliveries and verify the candidate and fallback can read every eligible event and existing sink object. Switch one consumer attachment, probe mixed-batch and duplicate settlement, then resume. [Shared cutover and rollback](../stateful-release.md#cutover-and-rollback)

## Stage, Test and Dev cleanup

Pause the synthetic consumer, preserve or settle each queued, dead-lettered and unconfirmed event. Reconcile missing sink objects and record audit retention before removing slot-owned resources. [Slot cleanup and evidence](../stateful-release.md#stage-test-and-dev-cleanup)

## Recovery, custody and data lifecycle

Jobs writes the redacted audit projection. Authority retains export evidence until independent sink confirmation and the retry and restore horizons clear. [Acknowledgment and custody matrix](../recovery-protocol.md#acknowledgment-custody-and-retention)
