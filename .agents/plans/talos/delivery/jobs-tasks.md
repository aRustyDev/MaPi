# Talos Jobs implementation tasks

[Delivery plan](index.md) · [Feature tracks](feature-tracks.md) · [Temporary work](transitional-work.md) · [Production SPEC](../../../../docs/src/talos/workers/jobs.md)

These are proposed implementation and evidence tasks. Existing W-series plans own status. Every deployed Worker uses private exposure, commit-qualified names, environment-specific bindings and secrets, Repo/Commit/Branch provenance, Flagship-compatible rollout, logs, traces, metrics, Issues and protected Logpush to R2. Apply the Worker SPEC alert owners, diagnostic queries, runbook actions and staging fire-and-clear checks.

## PoC

[Stage SPEC](../phase/00-poc/workers/jobs.md) · [W-001 · #194](https://github.com/aRustyDev/MaPi/issues/194)

<a id="task-jobs-poc-observe"></a>
### Redacted harness observations for lifecycle results

- **Sources** · [Stage SPEC](../phase/00-poc/workers/jobs.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · PoC. **Owner** · Experiment owner.
- **Depends on** · [Authority transaction](authority-tasks.md#task-authority-poc-transaction).
- **Deliverable** · Redacted harness observations for lifecycle results.
- **Acceptance** · Compare issue/rotate/revoke observations with primary state, distinguish committed effects from the injected rollback and preserve the redacted comparison before retiring fixture inputs.

<a id="task-jobs-poc-retire"></a>
### Retire synthetic observation inputs

- **Sources** · [Stage SPEC](../phase/00-poc/workers/jobs.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · PoC. **Owner** · Experiment owner.
- **Depends on** · [Observe](#task-jobs-poc-observe).
- **Deliverable** · Retire synthetic observation inputs.
- **Acceptance** · Keep safe verdicts and verify test credentials and temporary output stores are removed.

## Prototype

[Stage SPEC](../phase/01-prototype/workers/jobs.md) · [W-002 · #195](https://github.com/aRustyDev/MaPi/issues/195) · [W-003 · #196](https://github.com/aRustyDev/MaPi/issues/196) · [W-004 · #197](https://github.com/aRustyDev/MaPi/issues/197)

<a id="task-jobs-prototype-contract"></a>
### Versioned redacted audit event fields, canonical bytes, digest and stable scoped identity fixture

- **Sources** · [Stage SPEC](../phase/01-prototype/workers/jobs.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Prototype. **Owner** · Jobs and Authority owners.
- **Depends on** · [Authority lifecycle](authority-tasks.md#task-authority-prototype-lifecycle).
- **Deliverable** · Versioned redacted audit event fields, canonical bytes, digest and stable scoped identity fixture.
- **Acceptance** · Compare producer and future consumer bytes. Exclude raw key, principal, grant and request body. Confirm local audit survives restart and rolls back with failed mutation.

<a id="task-jobs-prototype-retire"></a>
### Retire synthetic audit fixtures and grants

- **Sources** · [Stage SPEC](../phase/01-prototype/workers/jobs.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Prototype. **Owner** · Jobs and Authority test owners.
- **Depends on** · [Contract](#task-jobs-prototype-contract).
- **Deliverable** · Retire synthetic audit fixtures and grants.
- **Acceptance** · Preserve redacted canonical examples and evidence while retaining authoritative transaction-local audit.

## MVP

[Stage SPEC](../phase/02-mvp/workers/jobs.md) · [W-005 · #198](https://github.com/aRustyDev/MaPi/issues/198) · [W-006 · #199](https://github.com/aRustyDev/MaPi/issues/199)

<a id="task-jobs-mvp-audit"></a>
### Trace-independent readback of durable audit on the exact candidate

- **Sources** · [Stage SPEC](../phase/02-mvp/workers/jobs.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · MVP. **Owner** · Authority and independent observer.
- **Depends on** · [Frozen deployment](implementation-tasks.md#task-deployment) and authorized observer on the same pin. For live W-006-C capture, require [W-005-D](implementation-tasks.md#gate-commitment) and [load preflight](implementation-tasks.md#task-load-prep).
- **Deliverable** · Trace-independent readback of durable audit on the exact candidate.
- **Acceptance** · With tracing disabled, observe scoped committed issue, rotation and revoke and verify redaction. Record export as deferred in the release manifest.

<a id="task-jobs-mvp-fixture"></a>
### Optional isolated consumer and sink contract fixture

- **Sources** · [Stage SPEC](../phase/02-mvp/workers/jobs.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · MVP. **Owner** · Jobs owner.
- **Depends on** · [Event contract](#task-jobs-prototype-contract).
- **Deliverable** · Optional isolated consumer and sink contract fixture.
- **Acceptance** · Prove exact duplicate, reordered event, conflicting bytes and mixed-batch independent settlement without coupling the serving path to the fixture.

<a id="task-jobs-mvp-retire"></a>
### Drain isolated Queue and DLQ and retire synthetic sink and grants

- **Sources** · [Stage SPEC](../phase/02-mvp/workers/jobs.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · MVP. **Owner** · Jobs test owner.
- **Depends on** · [Optional fixture](#task-jobs-mvp-fixture) when used.
- **Deliverable** · Drain isolated Queue and DLQ and retire synthetic sink and grants.
- **Acceptance** · Account for each message, preserve redacted evidence and remove run-owned resources after retention requirements clear.

## Production

[Stage SPEC](../../../../docs/src/talos/workers/jobs.md) · [W-007 · #200](https://github.com/aRustyDev/MaPi/issues/200) · [W-008 · #201](https://github.com/aRustyDev/MaPi/issues/201)

<a id="task-jobs-production-consumer"></a>
### Private Jobs Queue consumer, broker DLQ and scoped audit R2 sink

- **Sources** · [Stage SPEC](../../../../docs/src/talos/workers/jobs.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Production. **Owner** · Jobs owner.
- **Depends on** · [Authority outbox](authority-tasks.md#task-authority-production-outbox) and [event contract](#task-jobs-prototype-contract).
- **Deliverable** · Private Jobs Queue consumer, broker DLQ and scoped audit R2 sink.
- **Acceptance** · Reject unknown fields and invalid IDs, verify the v1 digest, and derive environment from the binding. On duplicate or ambiguous create, read and hash stored bytes before ack. In a mixed batch, ack valid siblings and route invalid/conflicting deliveries to DLQ after bounded retries. Reordering preserves the original object. The consumer has no redrive or attestation grant. Sink outage leaves credential operations available.

<a id="task-jobs-production-reconcile"></a>
### Outbox-to-sink reconciliation, same-ID redrive and signed confirmation

- **Sources** · [Stage SPEC](../../../../docs/src/talos/workers/jobs.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Production. **Owner** · Independent audit operator and Jobs owner.
- **Depends on** · [Consumer](#task-jobs-production-consumer).
- **Deliverable** · Outbox-to-sink reconciliation, same-ID redrive and signed confirmation.
- **Acceptance** · Expire a broker message before sink creation, compare retained outbox to sink and replay original bytes. Restart the operator scan at its project cursor, verify the captured high-water bound and keep the watermark behind unresolved gaps. Require a scope-, object- and digest-bound signed confirmation plus retention clearance before pruning. A lost confirmation is idempotent and a mismatch stays quarantined.

<a id="task-jobs-production-telemetry"></a>
### Per-Worker telemetry and operational alert qualifications

- **Sources** · [Stage SPEC](../../../../docs/src/talos/workers/jobs.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Production. **Owner** · Jobs on-call.
- **Depends on** · [Consumer](#task-jobs-production-consumer) and [reconciler](#task-jobs-production-reconcile) for the unconfirmed-age gauge.
- **Deliverable** · Per-Worker telemetry and operational alert qualifications.
- **Acceptance** · Exercise JOB-1 through JOB-3, TEL-1 and TEL-2 with owner, diagnostic, action, fire and clear. Verify queue retention matches platform limits.

<a id="task-jobs-production-retire"></a>
### Drain old consumers, DLQ and test sink

- **Sources** · [Stage SPEC](../../../../docs/src/talos/workers/jobs.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Production. **Owner** · Jobs and release owners.
- **Depends on** · [Reconcile](#task-jobs-production-reconcile) and [release](implementation-tasks.md#task-release).
- **Deliverable** · Drain old consumers, DLQ and test sink.
- **Acceptance** · Account for retained outbox, delayed deliveries and rollback readers before removing grants or resources. Keep production audit and required evidence.
