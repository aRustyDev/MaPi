# Prototype Worker implementation tasks

[Task register](../implementation-tasks.md) · [Feature tracks](../feature-tracks.md) · [Phased roadmap](../roadmap/phases.md) · [Temporary work](../transitional-work.md)

These are implementation planning records. Stage acceptance uses exact source, build, schema, binding, fixture and environment pins where relevant. Preserve existing evidence at its accepted scope and review changed pins before reuse. Owners are capability roles until assigned in the stage packet.

<a id="task-prototype-engine"></a>

## Engine

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/engine.md) · [Stage SPEC](../../phase/0003-identity-ownership/SPEC.md) · [Feature track](../feature-tracks.md#track-runtime) · [#214](https://github.com/aRustyDev/MaPi/issues/214)
- **Sequence and scope** · Prototype. Evidence and deployment scope follow the cited stage.
- **Depends on** · PoC Engine and verifier bounded handoff, stock oracle. Linked prerequisites · [poc-engine](poc.md#task-poc-engine) · [poc-password-verifier](poc.md#task-poc-password-verifier).
- **Owner** · Engine capability owner.
- **Deliverable** · Implement owner and schema checks, scoped mutation and provision receipts.
- **Acceptance** · Two project lanes and a foreign organization reject mismatched ownership, schema and stale generation. Identical retries return the original receipt, changed payloads conflict and independent readback confirms no foreign mutation. Interrupt session/device writes and verify their required shared commit boundary.

<a id="task-prototype-password-verifier"></a>

## Password Verifier

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/password-verifier.md) · [Stage SPEC](../../phase/0002-runtime-poc/SPEC.md) · [Feature track](../feature-tracks.md#track-runtime) · [#213](https://github.com/aRustyDev/MaPi/issues/213)
- **Sequence and scope** · Prototype. Evidence and deployment scope follow the cited stage.
- **Depends on** · PoC verifier comparison and scoped Engine contract. Linked prerequisites · [poc-password-verifier](poc.md#task-poc-password-verifier) · [prototype-engine](prototype.md#task-prototype-engine).
- **Owner** · Password Verifier capability owner.
- **Deliverable** · Bind Engine to the bounded private verifier with typed overload and cancellation behavior.
- **Acceptance** · Exercise concurrent compare and generate through the Engine entry point with bounded input, deadlines and cancellation. Distinguish mismatch from unavailable; verify wrong scope never reaches verification, verifier failure issues no session and failure never weakens the stored Argon2 policy.

<a id="task-prototype-edge"></a>

## Edge

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/edge.md) · [Stage SPEC](../../phase/0004-browser-contract/SPEC.md) · [Feature track](../feature-tracks.md#track-browser) · [#216](https://github.com/aRustyDev/MaPi/issues/216)
- **Sequence and scope** · Prototype. Evidence and deployment scope follow the cited stage.
- **Depends on** · Prototype Engine ownership and retained frontend. Linked prerequisites · [prototype-engine](prototype.md#task-prototype-engine) · [poc-edge](poc.md#task-poc-edge).
- **Owner** · Edge capability owner.
- **Deliverable** · Exercise private ingress admission for retained frontend routes across two origins.
- **Acceptance** · Reject forged host, foreign origin, unsupported route or method, copied flow and unsafe redirect before privileged forwarding. Verify the correct origin still reaches its own adapter and compare redirects, cookies and response behavior with the pinned stock oracle.

<a id="task-prototype-browser-session"></a>

## Browser Session

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/browser-session.md) · [Stage SPEC](../../phase/0005-live-session-contract/SPEC.md) · [Feature track](../feature-tracks.md#track-session) · [#219](https://github.com/aRustyDev/MaPi/issues/219)
- **Sequence and scope** · Prototype. Evidence and deployment scope follow the cited stage.
- **Depends on** · Prototype Engine ownership and private browser admission. Linked prerequisites · [prototype-engine](prototype.md#task-prototype-engine) · [prototype-edge](prototype.md#task-prototype-edge).
- **Owner** · Browser Session capability owner.
- **Deliverable** · Build scoped Browser and Session DO state, nonce and CSRF validation, one-use exchange, stock WhoAmI, inventory and final release fence.
- **Acceptance** · Verify owner-before-password, nonce and CSRF validation, one-use handoff, expiry, disable/re-enable and ambiguous logout. Interrupt a partial DO exchange and prove it releases no usable handle. A stale or unavailable authority denies release while a healthy neighboring session survives.

<a id="task-prototype-control"></a>

## Control

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/control.md) · [Stage SPEC](../../phase/0003-identity-ownership/SPEC.md) · [Feature track](../feature-tracks.md#track-journal) · [#214](https://github.com/aRustyDev/MaPi/issues/214)
- **Sequence and scope** · Prototype. Evidence and deployment scope follow the cited stage.
- **Depends on** · PoC receipt model and prototype Engine ownership. Linked prerequisites · [poc-control](poc.md#task-poc-control) · [prototype-engine](prototype.md#task-prototype-engine).
- **Owner** · Control capability owner.
- **Deliverable** · Resolve trusted scope and generation, provision through Engine receipts, and test an isolated ordered outbox/journal fixture.
- **Acceptance** · Reject stale generation and foreign ownership. An identical append returns its receipt. A later sequence waits while the earlier outbox record drains. A conflicting payload or unresolvable gap holds the affected lane. Independently read checkpoint and scoped records.

<a id="task-prototype-courier"></a>

## Courier

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/courier.md) · [Stage SPEC](../../phase/0013-courier-delivery/SPEC.md) · [Feature track](../feature-tracks.md#track-courier) · [#221](https://github.com/aRustyDev/MaPi/issues/221)
- **Sequence and scope** · Prototype. Evidence and deployment scope follow the cited stage.
- **Depends on** · 0003 ownership, 0004 browser contract and Engine committed job fixture. Linked prerequisites · [prototype-engine](prototype.md#task-prototype-engine) · [prototype-edge](prototype.md#task-prototype-edge) · [poc-courier](poc.md#task-poc-courier).
- **Owner** · Courier capability owner.
- **Deliverable** · Build the local sweep, opaque Queue wakeup, lease and synthetic provider settlement fixture.
- **Acceptance** · Inject duplicate and lost wakeups, expired lease and ambiguous provider reply. Verify fenced durable disposition and safe retry or parking before acknowledgment.

<a id="task-prototype-live-session-reader"></a>

## Live Session Reader

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/live-session-reader.md) · [Stage SPEC](../../phase/0010-capacity-readiness/SPEC.md) · [Feature track](../feature-tracks.md#track-reader) · [#227](https://github.com/aRustyDev/MaPi/issues/227)
- **Sequence and scope** · Prototype. Evidence and deployment scope follow the cited stage.
- **Depends on** · Prototype browser/session contract and pinned primary schema. Linked prerequisites · [prototype-browser-session](prototype.md#task-prototype-browser-session) · [poc-live-session-reader](poc.md#task-poc-live-session-reader).
- **Owner** · Live Session Reader capability owner.
- **Deliverable** · If investigated, prepare an optional B23 execute-only primary query via B24 and caller-side B29 cookie digest capability for a measured read constraint; keep keys in the separate verifier.
- **Acceptance** · Compare valid, rotated, revoked, expired, foreign, disabled, stronger-assurance and unavailable cases with stock policy. Record the exact schema and fallback behavior; only an explicitly unsupported proof may fall back to stock.

<a id="task-prototype-retirement"></a>

## Retire Prototype temporary work

- **Sources** · [Temporary work register](../transitional-work.md) · [Stage](../../phase/0005-live-session-contract/SPEC.md) · [#219](https://github.com/aRustyDev/MaPi/issues/219) · [Cleanup inventory](../../../../../docs/reports/kratos/cleanup-awareness-review.md#resource-inventory-and-retirement-acceptance)
- **Creating tasks and evidence windows** · [Engine ownership](#task-prototype-engine), [Edge admission](#task-prototype-edge), [Browser & Session](#task-prototype-browser-session) and [Control](#task-prototype-control), plus [Courier](#task-prototype-courier) or [Reader](#task-prototype-live-session-reader) when exercised.
- **Depends on** · Evidence capture and reconciliation for the affected window, with [operating controls](#task-prototype-operations) for any deployed resources. **Owner** · Identity, browser and affected binding owners.
- **Deliverable** · At fixture creation record temporary grants, processes, test ingress, owner/object markers, synthetic keys, queue or Reader resources and exact close/commit IDs as applicable. Close each local evidence window by detaching test access, reconciling session/owner intents and retiring only its disposable assets.
- **Acceptance** · Independently read the owning DB/DO and grant state, inspect promoted bindings for test-only access and verify the foreign and neighbor controls. Backing-session absence requires direct readback. Retain the active reconciler, unresolved intents and compatible reusable fixtures.

<a id="task-prototype-operations"></a>

## Qualify Prototype operating controls

- **Sources** · [Observability](../../../../../docs/src/kratos/observability.md) · [Stateful release](../../../../../docs/src/kratos/stateful-release.md) · [Contracts](../../../../../docs/src/kratos/service-contracts.md)
- **Depends on** · Each active Prototype deployment and its scoped bindings. **Owner** · Component and observability owners.
- **Deliverable** · Enable Worker observability and versioned contracts, document scoped configuration and rollback, and propagate redacted traces, logs and metrics.
- **Acceptance** · Independently observe each deployed Worker and its binding versions. Induce readiness loss while health remains observable and verify admission resumes after recovery. At pilot and production handoff, verify issue detection, Logpush to R2, and each alert owner, diagnostic query, runbook action and staging test.

<!-- OBS-v1 -->
## Worker observability acceptance

For Prototype, verify the active Worker and binding paths on an isolated deployment before exit. Keep non-serving fixtures explicitly scoped. Apply this to each selected role before sign-off. See [Kratos OBS-v1](../../observability.md#task-observe).
