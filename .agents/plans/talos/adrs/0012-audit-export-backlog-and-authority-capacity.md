---
status: proposed
date: 2026-12-08
---

# Talos ADR 0012 · Audit export backlog and Authority capacity

**Decision** · Open.

**Proposed decision owners** · Talos Authority and Jobs owners with the independent audit operator. Security and the release owner confirm custody and the supported outage envelope.

## Context

Authority commits lifecycle audit and eligible export data with canonical state. Jobs settles asynchronously, and an independent audit operator signs sink confirmation before pruning. This separates acknowledgment from ordinary sink failure. A longer outage can accumulate unconfirmed rows inside the same project store as key lifecycle. The existing lag alert describes how to detect a backlog but gives no storage reserve, retention interaction or supported sustained outage. [ADR 0007](0007-transactional-audit-and-export.md) · [F10](../../../../docs/diagrams/talos-cloudflare/flow-analysis/flows/audit-export.md) · [Acknowledgment classes](../../../../docs/src/talos/recovery-protocol.md#acknowledgment-custody-and-retention)

## Recommended option

For the first Production cohort, keep the transactional outbox and enroll only projects whose measured peak lifecycle traffic fits the supported outage window. Reserve project storage for revocation and its complete transaction, including lifecycle audit, redo and export evidence. Monitor bytes above the reserve and projected time to reach it alongside delivery lag. Stop new enrollment as the reserve approaches. Use an owner-approved policy to pause issuance or rotation if needed, and hold the affected project's admission if Authority can no longer guarantee a revoke commit.

Keep the original event ID and bytes through independent signed sink confirmation and retention clearance. If the measured outage window is insufficient, evaluate retaining independently sealed event bytes for replay with a compact local index. That alternative requires an explicit retention decision and restore proof that the exact bytes remain retrievable before a local copy can be removed.

## Options and trade-offs

| Option | Trade-off |
| --- | --- |
| Bound the supported outage using qualified local storage headroom and an isolated capacity reserve for lifecycle writes. | Keeps replay simple and keeps the outbox transaction boundary. Requires measured per-project write volume, explicit headroom, alert lead time and an incident response before the bound is reached. |
| Qualify independently sealed event bytes as retained replay custody and keep a compact local reconciliation index. | Reduces local growth during prolonged delivery failures. Requires a versioned reconstruction and watermark proof across restore, and a reviewed change to what can be compacted before sink confirmation. Keep exact original bytes and IDs available throughout. |
| Enroll only scopes within a measured export envelope and hold expansion when limits are approached. | Preserves the initial storage layout and reduces exposure. Narrows the service offering and still needs a bounded response for already enabled scopes and unconfirmed events. |

## Evidence and decision criteria

Measure project storage growth, alert lead time and lifecycle availability during a sustained queue and sink outage on the selected candidate. Demonstrate the reserve and the response at its threshold, including a successful revoke and an unaffected neighbor. Prove backlog drain and exact-byte redrive after broker expiry, restart reconciliation and verify that a gap or digest conflict prevents pruning. The release owner and Security must confirm the envelope and custody with the Authority, Jobs and audit owners. [TADR-06 qualification task](../delivery/adr-resolution.md#qualify-export-outage) · [Jobs reconciliation](../delivery/jobs-tasks.md#task-jobs-production-reconcile) · [#201](https://github.com/aRustyDev/MaPi/issues/201)

## Local implementation evidence

The synthetic reserve fixture preserved an eligible revoke during combined Queue and sink failure. It replayed exact bytes after expiry and blocked pruning at an unresolved conflict. W-008 still owns the measured capacity reserve, supported outage and drain, enrollment and hold policy, and export custody approvals. [Results and W-008 handoff](../../../../docs/reports/talos/adr-contract-experiments.md#adr-0012-local-evidence) · [TADR-06 focused run and remaining evidence](../../../../docs/reports/talos/tadr-06-local-qualification/index.md) · [W-008 candidate readiness](../../../../docs/reports/talos/tadr-06-candidate-readiness.md)
