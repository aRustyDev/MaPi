# PoC Worker implementation tasks

[Task register](../implementation-tasks.md) · [Feature tracks](../feature-tracks.md) · [Phased roadmap](../roadmap/phases.md) · [Temporary work](../transitional-work.md)

These are implementation planning records. Stage acceptance uses exact source, build, schema, binding, fixture and environment pins where relevant. Preserve existing evidence at its accepted scope and review changed pins before reuse. Owners are capability roles until assigned in the stage packet.

<a id="task-poc-engine"></a>

## Engine

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/engine.md) · [Stage SPEC](../../phase/0002-runtime-poc/SPEC.md) · [Feature track](../feature-tracks.md#track-runtime) · [#213](https://github.com/aRustyDev/MaPi/issues/213)
- **Sequence and scope** · PoC. Evidence and deployment scope follow the cited stage.
- **Depends on** · Stock oracle (#212), pinned runtime and synthetic database fixtures. Linked prerequisites · [poc-password-verifier](poc.md#task-poc-password-verifier).
- **Owner** · Engine capability owner.
- **Deliverable** · Build the Go/Wasm Engine transaction adapter and compare the bounded PostgreSQL and SQLite DO profiles. Capture versioned mutation receipts and package measurements.
- **Acceptance** · Compare password success and failure with stock. Interrupt before commit, independently inspect rollback and verify that no usable session exists; retry and restart both profiles. Record build, schema and fixture pins and remaining interruption and memory probes.

<a id="task-poc-password-verifier"></a>

## Password Verifier

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/password-verifier.md) · [Stage SPEC](../../phase/0002-runtime-poc/SPEC.md) · [Feature track](../feature-tracks.md#track-runtime) · [#213](https://github.com/aRustyDev/MaPi/issues/213)
- **Sequence and scope** · PoC. Evidence and deployment scope follow the cited stage.
- **Depends on** · Stock password fixture (#212). See [cross-stage task index](../implementation-tasks.md#worker-stage-tasks) for linked prerequisites.
- **Owner** · Password Verifier capability owner.
- **Deliverable** · Build the private native verifier compare/generate boundary with supported imported parameters and cancellation.
- **Acceptance** · Compare success, mismatch and supported imports against stock; generate a hash at the selected cost and verify that stock accepts it. Independently read encoded Argon2 costs. Record bounded concurrency, cancellation and isolate measurements without weakening parameters.

<a id="task-poc-edge"></a>

## Edge

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/edge.md) · [Stage SPEC](../../phase/0001-stock-contract/SPEC.md) · [Feature track](../feature-tracks.md#track-browser) · [#212](https://github.com/aRustyDev/MaPi/issues/212)
- **Sequence and scope** · PoC. Evidence and deployment scope follow the cited stage.
- **Depends on** · Pinned stock browser oracle. See [cross-stage task index](../implementation-tasks.md#worker-stage-tasks) for linked prerequisites.
- **Owner** · Edge capability owner.
- **Deliverable** · Capture stock admission, redirects, cookies and response behavior for the scoped password journey.
- **Acceptance** · Record reproducible request/response fixtures and artifact pins, including rejected requests. Verify fixtures contain no credentials.

<a id="task-poc-browser-session"></a>

## Browser Session

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/browser-session.md) · [Stage SPEC](../../phase/0002-runtime-poc/SPEC.md) · [Feature track](../feature-tracks.md#track-session) · [#213](https://github.com/aRustyDev/MaPi/issues/213)
- **Sequence and scope** · PoC. Evidence and deployment scope follow the cited stage.
- **Depends on** · Engine transaction fixture and stock WhoAmI oracle. Linked prerequisites · [poc-engine](poc.md#task-poc-engine).
- **Owner** · Browser Session capability owner.
- **Deliverable** · Exercise a disposable login, session read and direct revoke through the bounded fixture.
- **Acceptance** · Independently verify the first read after revoke denies access while a neighboring session succeeds. Record observable stock differences and exact pins.

<a id="task-poc-control"></a>

## Control

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/control.md) · [Stage SPEC](../../phase/0002-runtime-poc/SPEC.md) · [Feature track](../feature-tracks.md#track-journal) · [#213](https://github.com/aRustyDev/MaPi/issues/213)
- **Sequence and scope** · PoC. Evidence and deployment scope follow the cited stage.
- **Depends on** · Engine transaction and receipt fixture. Linked prerequisites · [poc-engine](poc.md#task-poc-engine).
- **Owner** · Control capability owner.
- **Deliverable** · Inventory scoped acknowledgment classes and model a committed mutation followed by a lost reply.
- **Acceptance** · Demonstrate receipt identity for an identical retry and record unresolved recovery evidence and ownership without promising a production recovery objective.

<a id="task-poc-courier"></a>

## Courier

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/courier.md) · [Stage SPEC](../../phase/0001-stock-contract/SPEC.md) · [Feature track](../feature-tracks.md#track-courier) · [#212](https://github.com/aRustyDev/MaPi/issues/212)
- **Sequence and scope** · PoC. Evidence and deployment scope follow the cited stage.
- **Depends on** · Stock account-operation oracle. See [cross-stage task index](../implementation-tasks.md#worker-stage-tasks) for linked prerequisites.
- **Owner** · Courier capability owner.
- **Deliverable** · Capture how the stock account operation creates its delivery job.
- **Acceptance** · Read the committed job independently and associate it with the operation. Preserve a redacted fixture and dependency on the later Engine job contract.

<a id="task-poc-live-session-reader"></a>

## Live Session Reader

- **Sources** · [Worker SPEC](../../../../../docs/src/kratos/workers/live-session-reader.md) · [Stage SPEC](../../phase/0001-stock-contract/SPEC.md) · [Feature track](../feature-tracks.md#track-reader) · [#212](https://github.com/aRustyDev/MaPi/issues/212)
- **Sequence and scope** · PoC. Evidence and deployment scope follow the cited stage.
- **Depends on** · Stock WhoAmI oracle. See [cross-stage task index](../implementation-tasks.md#worker-stage-tasks) for linked prerequisites.
- **Owner** · Live Session Reader capability owner.
- **Deliverable** · Record the stock session-read oracle for later optional Reader qualification.
- **Acceptance** · Capture valid, expired, revoked and unavailable-authority results, a healthy neighbor and version pins. Reader implementation remains conditional on a measured need.

<a id="task-poc-retirement"></a>

## Retire PoC temporary work

- **Sources** · [Temporary work register](../transitional-work.md) · [Stage](../../phase/0002-runtime-poc/SPEC.md) · [#213](https://github.com/aRustyDev/MaPi/issues/213) · [Cleanup inventory](../../../../../docs/reports/kratos/cleanup-awareness-review.md#resource-inventory-and-retirement-acceptance)
- **Creating tasks and evidence windows** · [0001 stock oracle](../../phase/0001-stock-contract/SPEC.md), [Engine](#task-poc-engine) and [Verifier](#task-poc-password-verifier).
- **Depends on** · Evidence capture and reconciliation for the affected window, with [operating controls](#task-poc-operations) for any deployed resources. **Owner** · Engine, verifier and fixture owners.
- **Deliverable** · Before launch, record local PIDs/ports, container and image IDs, build/scratch paths, fixture DB/DO scope and temporary credentials. After each run or failure, stop the controls and drain verifier calls, expire synthetic sessions, and retire owned temporary resources once parity or failure evidence is captured.
- **Acceptance** · Independently verify stopped processes, absent fixture resources or expired state, rollback readback and no privileged hooks in a promoted package. Retain checksums and reproducible nonprivileged inputs. Resolve unknown create/delete outcomes against the original scope before clearing the window.

<a id="task-poc-operations"></a>

## Qualify PoC operating controls

- **Sources** · [Observability](../../../../../docs/src/kratos/observability.md) · [Stateful release](../../../../../docs/src/kratos/stateful-release.md) · [Contracts](../../../../../docs/src/kratos/service-contracts.md)
- **Depends on** · Each active PoC deployment and its scoped bindings. **Owner** · Component and observability owners.
- **Deliverable** · Enable Worker observability and versioned contracts, document scoped configuration and rollback, and propagate redacted traces, logs and metrics.
- **Acceptance** · Independently observe each deployed Worker and its binding versions. Induce readiness loss while health remains observable and verify admission resumes after recovery. At pilot and production handoff, verify issue detection, Logpush to R2, and each alert owner, diagnostic query, runbook action and staging test.

<!-- OBS-v1 -->
## Worker observability acceptance

For PoC, capture local operation, denial and recovery evidence. Require deployed telemetry if hosted. Apply this to each selected role before sign-off. See [Kratos OBS-v1](../../observability.md#task-observe).
