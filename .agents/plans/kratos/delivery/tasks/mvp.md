# Private MVP Worker implementation tasks

[Task register](../implementation-tasks.md) · [Feature tracks](../feature-tracks.md) · [Phased roadmap](../roadmap/phases.md) · [Temporary work](../transitional-work.md)

These are implementation planning records. Stage acceptance uses exact source, build, schema, binding, fixture and environment pins where relevant. Preserve existing evidence at its accepted scope and review changed pins before reuse. Owners are capability roles until assigned in the stage packet.

<a id="task-mvp-edge"></a>

## Edge

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/edge.md) · [Stage SPEC](../../phase/0007-hosted-browser/SPEC.md) · [Feature track](../feature-tracks.md#track-browser) · [#143](https://github.com/aRustyDev/MaPi/issues/143)
- **Sequence and scope** · Private MVP. Evidence and deployment scope follow the cited stage.
- **Depends on** · 0006 private candidate and prototype admission. Linked prerequisites · [prototype-edge](prototype.md#task-prototype-edge) · [prototype-browser-session](prototype.md#task-prototype-browser-session).
- **Owner** · Edge capability owner.
- **Deliverable** · Pin private ingress, retained frontend and binding versions for both hosted project lanes.
- **Acceptance** · Read serving route and asset versions independently. Exercise approved and denied requests and restore the documented previous composition after a rollback drill.

<a id="task-mvp-browser-session"></a>

## Browser Session

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/browser-session.md) · [Stage SPEC](../../phase/0009-hydra-grant-lifecycle/SPEC.md) · [Feature track](../feature-tracks.md#track-session) · [#142](https://github.com/aRustyDev/MaPi/issues/142)
- **Sequence and scope** · Private MVP. Evidence and deployment scope follow the cited stage.
- **Depends on** · 0005 live fence, 0006 candidate, 0007 hosted baseline and Hydra #133. Linked prerequisites · [prototype-browser-session](prototype.md#task-prototype-browser-session) · [mvp-edge](mvp.md#task-mvp-edge).
- **Owner** · Browser Session capability owner.
- **Deliverable** · Qualify hosted browser and session cases plus the exact Hydra release/revoke race and adopted account journeys.
- **Acceptance** · Exercise both race orderings and unavailable authority. Reconcile all created and ambiguous grants and confirm a neighboring grant stays valid. Final #143 also requires applicable 0014 evidence. Verify the chosen Engine redemption boundary, settings-only denial and staged recovery cases under the open [account journey gate](../implementation-tasks.md#gate-email).

<a id="task-mvp-engine"></a>

## Engine

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/engine.md) · [Stage SPEC](../../phase/0008-operator-reads/SPEC.md) · [Feature track](../feature-tracks.md#track-runtime) · [#223](https://github.com/aRustyDev/MaPi/issues/223)
- **Sequence and scope** · Private MVP. Evidence and deployment scope follow the cited stage.
- **Depends on** · 0003 ownership, 0005 session contract and 0006 private candidate. Linked prerequisites · [prototype-engine](prototype.md#task-prototype-engine) · [prototype-browser-session](prototype.md#task-prototype-browser-session).
- **Owner** · Engine capability owner.
- **Deliverable** · Qualify private PostgreSQL/Hyperdrive authority, scoped operator reads, cursor behavior and durable Courier job state.
- **Acceptance** · Read back both lanes, roles, schema and exact candidate. Reject foreign scopes and cursors, paginate ties and empty sessions, and keep credentials out of projections. Independently verify canonical session checks, committed job state and typed origin failure against the selected Courier and browser paths.

<a id="task-mvp-password-verifier"></a>

## Password Verifier

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/password-verifier.md) · [Stage SPEC](../../phase/0011-sustained-capacity/SPEC.md) · [Feature track](../feature-tracks.md#track-runtime) · [#227](https://github.com/aRustyDev/MaPi/issues/227)
- **Sequence and scope** · Private MVP. Evidence and deployment scope follow the cited stage.
- **Depends on** · Exact candidate and passing 0010 preflight. Linked prerequisites · [prototype-password-verifier](prototype.md#task-prototype-password-verifier) · [mvp-engine](mvp.md#task-mvp-engine).
- **Owner** · Password Verifier capability owner.
- **Deliverable** · Size and qualify the native Worker/Container on the same two-lane mixed workload as Engine.
- **Acceptance** · Independently check hash parameters and report all offered and completed attempts. Record verifier image and timing with no observed CPU, memory or overload failures.

<a id="task-mvp-courier"></a>

## Courier

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/courier.md) · [Stage SPEC](../../phase/0013-courier-delivery/SPEC.md) · [Feature track](../feature-tracks.md#track-courier) · [#221](https://github.com/aRustyDev/MaPi/issues/221)
- **Sequence and scope** · Private MVP. Evidence and deployment scope follow the cited stage.
- **Depends on** · Prototype Courier fixture, 0006 and approved project, sender and recipient. Linked prerequisites · [prototype-courier](prototype.md#task-prototype-courier) · [mvp-engine](mvp.md#task-mvp-engine) · [mvp-edge](mvp.md#task-mvp-edge).
- **Owner** · Courier capability owner.
- **Deliverable** · Qualify the provider, durable lease, dispatch reference, fenced settlement, DLQ and redrive path for the adopted invitation.
- **Acceptance** · With the approved project, sender and recipient, independently verify actual invitation delivery and provider evidence. Interrupt before egress and after provider acceptance, expire the lease and reconcile by stable reference or park. Verify canonical disposition before Queue acknowledgment and no blind duplicate; retain unresolved effects as owned cleanup items.

<a id="task-mvp-control"></a>

## Control

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/control.md) · [Stage SPEC](../../phase/0012-origin-outage/SPEC.md) · [Feature track](../feature-tracks.md#track-journal) · [#227](https://github.com/aRustyDev/MaPi/issues/227)
- **Sequence and scope** · Private MVP. Evidence and deployment scope follow the cited stage.
- **Depends on** · 0006 candidate, 0005 live authority, Hydra [#133](https://github.com/aRustyDev/MaPi/issues/133) and grant mapping for hosted reconciliation, and authorized isolated fault topology. Linked prerequisites · [prototype-control](prototype.md#task-prototype-control) · [mvp-engine](mvp.md#task-mvp-engine) · [prototype-browser-session](prototype.md#task-prototype-browser-session) · [Hydra qualification](../implementation-tasks.md#task-hydra).
- **Owner** · Control capability owner.
- **Deliverable** · Qualify private operator and Workflow admission, isolated hold and recovery, and exercise the journal in an isolated lane.
- **Acceptance** · Exercise the scheduled B07 scan and persisted intent when B20 start or B21 settlement reply is lost; resume the original close ID, independently read Session, Control and Hydra receipts and preserve the local fence. During the origin fault deny affected-lane release and keep an independent neighbor healthy. Restore the same endpoint, read back the state, and record the candidate and fault provenance.

<a id="task-mvp-live-session-reader"></a>

## Live Session Reader

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/live-session-reader.md) · [Stage SPEC](../../phase/0010-capacity-readiness/SPEC.md) · [Feature track](../feature-tracks.md#track-reader) · [#227](https://github.com/aRustyDev/MaPi/issues/227)
- **Sequence and scope** · Private MVP. Conditional if the Reader is selected.
- **Depends on** · Prototype Reader parity, pinned schema, reviewed routine and 0006 candidate. Linked prerequisites · [prototype-live-session-reader](prototype.md#task-prototype-live-session-reader) · [mvp-engine](mvp.md#task-mvp-engine).
- **Owner** · Live Session Reader capability owner.
- **Deliverable** · Prepare the optional Reader profile including B29 digest, execute-only role, routine, cache-disabled binding and rollback.
- **Acceptance** · If selected, prove exact hosted parity and assurance behavior before the 45-second preflight. Deny unavailable reads and record serving policy, role and rollback. Otherwise use the stock profile.

<a id="task-mvp-retirement"></a>

## Retire Private MVP temporary work

- **Sources** · [Temporary work register](../transitional-work.md) · [Stage](../../phase/0015-mvp-handoff/SPEC.md) · [#227](https://github.com/aRustyDev/MaPi/issues/227) · [Cleanup inventory](../../../../../docs/reports/kratos/cleanup-awareness-review.md#resource-inventory-and-retirement-acceptance)
- **Creating tasks and evidence windows** · [Private candidate](../implementation-tasks.md#task-private), [hosted browser](../implementation-tasks.md#task-hosted), [operator](../implementation-tasks.md#task-operator), [Hydra](../implementation-tasks.md#task-hydra), [capacity and outage](../implementation-tasks.md#task-operations), [Courier and account journeys](../implementation-tasks.md#gate-email) and the [Reader](#task-mvp-live-session-reader) if used.
- **Depends on** · Evidence capture and reconciliation for the affected window, with [operating controls](#task-mvp-operations) for any deployed resources. **Owner** · Staging and each window's service and infrastructure owners.
- **Deliverable** · Open a separate private manifest per hosted window before creation. Record the two-lane scope, serving and rollback targets, seed sentinels, temporary access, exact grants, fault resources, job/provider references and telemetry capture ownership. Close the window after success, failure or interruption using its specific retirement checks.
- **Acceptance** · Independently read back serving versions, scoped SQL cleanup and neighbor continuity. Close Hydra or mail effects using owner receipts, and restore the same fault endpoint before retirement. Park uncertain work and record owner, next check and hold. The 0015 dossier needs a disposition for every applicable window.

<a id="task-mvp-operations"></a>

## Qualify Private MVP operating controls

- **Sources** · [Observability](../../../../../docs/src/kratos/observability.md) · [Stateful release](../../../../../docs/src/kratos/stateful-release.md) · [Contracts](../../../../../docs/src/kratos/service-contracts.md)
- **Depends on** · Each active Private MVP deployment and its scoped bindings. **Owner** · Component and observability owners.
- **Deliverable** · Enable Worker observability and versioned contracts, document scoped configuration and rollback, and propagate redacted traces, logs and metrics.
- **Acceptance** · Independently observe each deployed Worker and its binding versions. Induce readiness loss while health remains observable and verify admission resumes after recovery. At pilot and production handoff, verify issue detection, Logpush to R2, and each alert owner, diagnostic query, runbook action and staging test.

<!-- OBS-v1 -->
## Worker observability acceptance

For MVP, exercise operational dashboards, owner notification, alert clearing and telemetry loss under the agreed workload. Apply this to each selected role before sign-off. See [Kratos OBS-v1](../../observability.md#task-observe).
