# Production Worker implementation tasks

[Task register](../implementation-tasks.md) · [Feature tracks](../feature-tracks.md) · [Phased roadmap](../roadmap/phases.md) · [Temporary work](../transitional-work.md)

These are implementation planning records. Stage acceptance uses exact source, build, schema, binding, fixture and environment pins where relevant. Preserve existing evidence at its accepted scope and review changed pins before reuse. Owners are capability roles until assigned in the stage packet.

<a id="task-production-engine"></a>

## Engine

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/engine.md) · [Stage SPEC](../../phase/0016-recovery-failover/SPEC.md) · [Feature track](../feature-tracks.md#track-runtime) · [#229](https://github.com/aRustyDev/MaPi/issues/229)
- **Sequence and scope** · Production. Evidence and deployment scope follow the cited stage.
- **Depends on** · MVP-compatible Engine, qualified journal and W-009. Linked prerequisites · [mvp-engine](mvp.md#task-mvp-engine) · [mvp-control](mvp.md#task-mvp-control) · [mvp-courier](mvp.md#task-mvp-courier) · [mvp-browser-session](mvp.md#task-mvp-browser-session).
- **Owner** · Engine capability owner.
- **Deliverable** · Join SQL mutations and encrypted ordered outbox to B25/B26, then implement restoring Engine receipt replay via B12/B27.
- **Acceptance** · Inject lost commit and append replies, duplicate/conflict, gaps and restart. Restore a pre-change backup through the sealed mark and compare every covered receipt with independent evidence. Hold the scope when coverage or keys are missing.

<a id="task-production-control"></a>

## Control

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/control.md) · [Stage SPEC](../../phase/0016-recovery-failover/SPEC.md) · [Feature track](../feature-tracks.md#track-journal) · [#229](https://github.com/aRustyDev/MaPi/issues/229)
- **Sequence and scope** · Production. Evidence and deployment scope follow the cited stage.
- **Depends on** · [Journal protocol foundation](../implementation-tasks.md#task-journal-foundation), W-009 and authorized loss topology. Full qualification also joins the production Courier integration; build and exercise the protocol before requiring that joint evidence. Linked prerequisites · [mvp-control](mvp.md#task-mvp-control) · [mvp-engine](mvp.md#task-mvp-engine) · [mvp-courier](mvp.md#task-mvp-courier) · [mvp-browser-session](mvp.md#task-mvp-browser-session).
- **Owner** · Control capability owner.
- **Deliverable** · Qualify B25–B28 on the separate private journal deployment selected in [ADR 0013](../../adrs/0013-journal-deployment-isolation.md). Control’s Workflows retain scoped B12 receipt-only recovery orchestration.
- **Acceptance** · Reject Workflow, stale-writer and foreign-lane replay. Independently verify Workflow releases cannot reach or rebind B28. Verify checkpoint, contiguous receipts, tombstones, keys and compatible journal rollback through the measured restore age. Record approved loss model, RPO/RTO and independent reopen decision.

<a id="task-production-browser-session"></a>

## Browser Session

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/browser-session.md) · [Stage SPEC](../../phase/0017-cohort-cutover/SPEC.md) · [Feature track](../feature-tracks.md#track-session) · [#231](https://github.com/aRustyDev/MaPi/issues/231)
- **Sequence and scope** · Production. Evidence and deployment scope follow the cited stage.
- **Depends on** · Qualified Engine/Control recovery and 0016 receipt. Linked prerequisites · [production-engine](production.md#task-production-engine) · [production-control](production.md#task-production-control).
- **Owner** · Browser Session capability owner.
- **Deliverable** · Fence session issuance, release and revocation through authority transfer and reversal.
- **Acceptance** · Independently verify old sessions deny in both directions, acknowledged revocations remain denied and the unaffected neighbor remains available. Unknown authority holds the affected scope.

<a id="task-production-courier"></a>

## Courier

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/courier.md) · [Stage SPEC](../../phase/0016-recovery-failover/SPEC.md) · [Feature track](../feature-tracks.md#track-courier) · [#229](https://github.com/aRustyDev/MaPi/issues/229)
- **Sequence and scope** · Production. Evidence and deployment scope follow the cited stage.
- **Depends on** · Working Engine/Control [journal protocol foundation](../implementation-tasks.md#task-journal-foundation), Engine job receipts and [MVP Courier settlement](mvp.md#task-mvp-courier).
- **Owner** · Courier capability owner.
- **Deliverable** · Integrate journal-covered enqueue and terminal dispositions and controlled DLQ redrive. This supplies evidence for full [journal qualification](../implementation-tasks.md#task-journal); it does not wait for that qualification.
- **Acceptance** · In the isolated foundation lane, restore and reconcile accepted, parked and ambiguous jobs without blind duplicate sends; independently read the enqueue and terminal-disposition receipts. Route redrive through Control B12, Engine eligibility and Courier sweep as sole publisher. This evidence joins the journal qualification; it does not itself approve the stronger acknowledgment.

<a id="task-production-password-verifier"></a>

## Password Verifier

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/password-verifier.md) · [Stage SPEC](../../phase/0018-production-handoff/SPEC.md) · [Feature track](../feature-tracks.md#track-runtime) · [#232](https://github.com/aRustyDev/MaPi/issues/232)
- **Sequence and scope** · Production. Evidence and deployment scope follow the cited stage.
- **Depends on** · Qualified candidate, hash compatibility and recovery rehearsal. Linked prerequisites · [mvp-password-verifier](mvp.md#task-mvp-password-verifier) · [production-engine](production.md#task-production-engine).
- **Owner** · Password Verifier capability owner.
- **Deliverable** · Document and qualify image provenance, patch/rebuild, compatible rollback and verifier custody.
- **Acceptance** · Reproduce the exact supported image and compare old and new compatible hashes independently. Exercise overload, rotation and rollback on the selected image; retain support for every retained credential format. A changed image or encoded policy triggers impact review and affected capacity and recovery evidence replay.

<a id="task-production-edge"></a>

## Edge

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/edge.md) · [Stage SPEC](../../phase/0018-production-handoff/SPEC.md) · [Feature track](../feature-tracks.md#track-browser) · [#232](https://github.com/aRustyDev/MaPi/issues/232)
- **Sequence and scope** · Production. Evidence and deployment scope follow the cited stage.
- **Depends on** · Private pilot, compatible bindings, 0016/0017 receipts and public rollout decision. Linked prerequisites · [mvp-edge](mvp.md#task-mvp-edge) · [production-browser-session](production.md#task-production-browser-session) · [production-control](production.md#task-production-control).
- **Owner** · Edge capability owner.
- **Deliverable** · Qualify public allowlists, Flagship version selection, route, asset and response parity and rollback.
- **Acceptance** · Exercise allowed and denied origins, allowlisted cohort selection and mixed compatible releases. After a timeout following dispatch, reconcile the original owner receipt instead of repeating an uncertain mutation. Read back serving versions and verify compatible asset/state rollback. Keep public activation behind its separate decision.

<a id="task-production-live-session-reader"></a>

## Live Session Reader

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/live-session-reader.md) · [Stage SPEC](../../phase/0018-production-handoff/SPEC.md) · [Feature track](../feature-tracks.md#track-reader) · [#232](https://github.com/aRustyDev/MaPi/issues/232)
- **Sequence and scope** · Production. Conditional if the Reader is selected.
- **Depends on** · Reader selected for the candidate, MVP parity and restored primary schema. Linked prerequisites · [mvp-live-session-reader](mvp.md#task-mvp-live-session-reader) · [production-engine](production.md#task-production-engine).
- **Owner** · Live Session Reader capability owner.
- **Deliverable** · If retained, qualify Reader against restored authority generation and release compatibility.
- **Acceptance** · Prove fresh scoped results after restore or transfer, retain the Browser final fence and deny stale, foreign or unavailable authority. Verify that only explicitly unsupported proofs fall back per call; separately qualify deliberate rollback of the execute-only routine and binding to stock with oracle parity.

<a id="task-production-retirement"></a>

## Retire Production temporary work

- **Sources** · [Temporary work register](../transitional-work.md) · [Stage](../../phase/0017-cohort-cutover/SPEC.md) · [#231](https://github.com/aRustyDev/MaPi/issues/231) · [Cleanup inventory](../../../../../docs/reports/kratos/cleanup-awareness-review.md#resource-inventory-and-retirement-acceptance)
- **Creating tasks and evidence windows** · [Journal bootstrap](../implementation-tasks.md#task-journal), [0016 recovery](../implementation-tasks.md#task-recovery), [0017 reversal](../implementation-tasks.md#task-cutover) and the [0018 composition rehearsal](../implementation-tasks.md#gate-composition).
- **Depends on** · Evidence capture and reconciliation for the affected window, with [operating controls](#task-production-operations) for any deployed resources. **Owner** · Recovery, release and independent evidence custodians.
- **Deliverable** · Before exercising each window, record old/new primaries and generations, scope holds, backup and seal, Workflow IDs, candidate and rollback references, slot-only route/Flagship selections, archive and test-key custody. Drain or park in-flight work and verify exact references before removal. Keep compatible state and evidence after rollback.
- **Acceptance** · Independently verify one writer, closed test authority and verified disposal or explicit retention of each resource. Keep necessary keys, receipts, tombstones and checkpoints through approved restore, retry and rollback horizons. Retain a hold when restore coverage or provider evidence cannot be proved.

<a id="task-production-operations"></a>

## Qualify Production operating controls

- **Sources** · [Observability](../../../../../docs/src/kratos/observability.md) · [Stateful release](../../../../../docs/src/kratos/stateful-release.md) · [Contracts](../../../../../docs/src/kratos/service-contracts.md)
- **Depends on** · Each active Production deployment and its scoped bindings. **Owner** · Component and observability owners.
- **Deliverable** · Enable Worker observability and versioned contracts, document scoped configuration and rollback, and propagate redacted traces, logs and metrics.
- **Acceptance** · Independently observe each deployed Worker and its binding versions. Induce readiness loss while health remains observable and verify admission resumes after recovery. At pilot and production handoff, verify issue detection, Logpush to R2, and each alert owner, diagnostic query, runbook action and staging test.

<!-- OBS-v1 -->
## Worker observability acceptance

For Production, verify service objectives, continuous monitoring, incident recovery, rollback and retention on the selected build. Apply this to each selected role before sign-off. See [Kratos OBS-v1](../../observability.md#task-observe).
