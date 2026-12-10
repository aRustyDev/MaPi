# Talos Admin implementation tasks

[Delivery plan](index.md) · [Feature tracks](feature-tracks.md) · [Temporary work](transitional-work.md) · [Production SPEC](../../../../docs/src/talos/workers/admin.md)

These are proposed implementation and evidence tasks. Existing W-series plans own status. Every deployed Worker uses private exposure, commit-qualified names, environment-specific bindings and secrets, Repo/Commit/Branch provenance, Flagship-compatible rollout, logs, traces, metrics, Issues and protected Logpush to R2. Apply the Worker SPEC alert owners, diagnostic queries, runbook actions and staging fire-and-clear checks.

## PoC

[Stage SPEC](../phase/00-poc/workers/admin.md) · [W-001 · #194](https://github.com/aRustyDev/MaPi/issues/194)

<a id="task-admin-poc-caller"></a>
### Synthetic operator caller for two project tokens

- **Sources** · [Stage SPEC](../phase/00-poc/workers/admin.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · PoC. **Owner** · Admin fixture owner.
- **Depends on** · [Authority fixture](authority-tasks.md#task-authority-poc-transaction).
- **Deliverable** · Synthetic operator caller for two project tokens.
- **Acceptance** · Compare status, ID, Location and one-time secret with the native oracle. Same request returns metadata without another secret and foreign project is rejected.

<a id="task-admin-poc-retire"></a>
### Retire synthetic tokens and caller controls

- **Sources** · [Stage SPEC](../phase/00-poc/workers/admin.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · PoC. **Owner** · Admin fixture owner.
- **Depends on** · [Wire comparison](authority-tasks.md#task-authority-poc-wire) before revoking caller tokens.
- **Deliverable** · Retire synthetic tokens and caller controls.
- **Acceptance** · Preserve redacted results, revoke test tokens and confirm no promoted route accepts them.

## Prototype

[Stage SPEC](../phase/01-prototype/workers/admin.md) · [W-002 · #195](https://github.com/aRustyDev/MaPi/issues/195) · [W-003 · #196](https://github.com/aRustyDev/MaPi/issues/196) · [W-004 · #197](https://github.com/aRustyDev/MaPi/issues/197)

<a id="task-admin-prototype-grants"></a>
### Scoped read and prepared-write grants with requester identity, client request ID and separate owner nonce

- **Sources** · [Stage SPEC](../phase/01-prototype/workers/admin.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Prototype. **Owner** · MaPi Owner and Admin owners.
- **Depends on** · [Authority lifecycle (W-002-A)](authority-tasks.md#task-authority-prototype-lifecycle) and [wire fixtures](implementation-tasks.md#task-wire-contract) for W-002-B acceptance.
- **Deliverable** · Scoped read and prepared-write grants with requester identity, client request ID and separate owner nonce.
- **Acceptance** · Reject wrong principal, project, action and CSRF. Recheck route and grant after policy evaluation and prevent foreign receipt access. For the deployed Prototype fixture, verify its private exposure, redacted Issues and Logpush row before hosted replay. [Telemetry baseline](../../../../docs/src/talos/stateful-release.md#telemetry-and-alert-evaluation)

<a id="task-admin-prototype-replay"></a>
### Intent settlement and same-nonce resolution over trusted hosted transport

- **Sources** · [Stage SPEC](../phase/01-prototype/workers/admin.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Prototype. **Owner** · Admin and MaPi Owner owners.
- **Depends on** · [Grants](#task-admin-prototype-grants) and [Authority lifecycle](authority-tasks.md#task-authority-prototype-lifecycle). Confirm [custodian and verifier assignments](implementation-tasks.md#task-hosted-cleanup-custodians) before hosted W-002-C.
- **Deliverable** · Intent settlement and same-nonce resolution over trusted hosted transport.
- **Acceptance** · Lose issue and rotation responses, race cancellation with delayed execution and restart. Produce one durable outcome, metadata-only replay, no second secret and no foreign disclosure.

<a id="task-admin-prototype-retire"></a>
### Retire lost-response relay, scoped grants and seeded operator fixtures

- **Sources** · [Stage SPEC](../phase/01-prototype/workers/admin.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Prototype. **Owner** · Admin and MaPi Owner test owners.
- **Depends on** · [Replay](#task-admin-prototype-replay).
- **Deliverable** · Retire lost-response relay, scoped grants and seeded operator fixtures.
- **Acceptance** · Settle or retain each owner barrier under its original nonce. Preserve terminal evidence and revoke only run-owned privileges.

## MVP

[Stage SPEC](../phase/02-mvp/workers/admin.md) · [W-005 · #198](https://github.com/aRustyDev/MaPi/issues/198) · [W-006 · #199](https://github.com/aRustyDev/MaPi/issues/199)

<a id="task-admin-mvp-facade"></a>
### Private Admin facade using `MAPI_ADMIN_OWNER` and `TALOS_MANAGEMENT` with protected intake

- **Sources** · [Stage SPEC](../phase/02-mvp/workers/admin.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · MVP. **Owner** · Admin owner.
- **Depends on** · [Prototype gate](implementation-tasks.md#gate-prototype) and MaPi Owner integration.
- **Deliverable** · Private Admin facade using `MAPI_ADMIN_OWNER` and `TALOS_MANAGEMENT` with protected intake.
- **Acceptance** · Against contract doubles, require a read grant for inventory and a prepared command for mutations and rotation-receipt lookup. Reject a swapped method or grant. Return 503 on an unknown outcome, keep the owner barrier and set no-store at intake. The [hosted matrix](#task-admin-mvp-qualification) exercises both actual bindings.

<a id="task-admin-mvp-qualification"></a>
### Candidate-specific Admin matrix and deployed telemetry

- **Sources** · [Stage SPEC](../phase/02-mvp/workers/admin.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · MVP. **Owner** · Admin and qualification owners.
- **Depends on** · [Frozen private deployment](implementation-tasks.md#task-deployment), which includes the facade and Authority. The protected matrix uses API-only administration under the [v1 product decision #230](https://github.com/aRustyDev/MaPi/issues/230).
- **Deliverable** · Candidate-specific Admin matrix and deployed telemetry.
- **Acceptance** · Repeat affected W-002 cases on both projects. Drop the Authority response and the Owner settlement response separately. Verify proof scope, nonce, argument/result digests, status, writer generation and terminal disposition before clearing the barrier. Fresh issue returns 201/Location and one secret only after settlement, replay returns metadata, fresh revoke returns 204, and uncertain replies return 503. Check unauthorized receipt absence and zero effects on dependency failure. Exercise independent credential lanes. Exercise ADM-1, ADM-2, TEL-1 and TEL-2 with diagnostic, action and staging fire-and-clear evidence.

<a id="task-admin-mvp-retire"></a>
### Remove fixture-only grants, evidence endpoints and compatibility bridge

- **Sources** · [Stage SPEC](../phase/02-mvp/workers/admin.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · MVP. **Owner** · Admin and qualification owners.
- **Depends on** · [Qualification](#task-admin-mvp-qualification) for that run. Keep any shared observer grant through [load closeout](implementation-tasks.md#task-load-closeout) and any rollback binding through its last eligible caller.
- **Deliverable** · Remove fixture-only grants, evidence endpoints and compatibility bridge.
- **Acceptance** · Reconcile pending nonces, revoke disposable grants and prove ordinary callers cannot invoke qualification controls. Preserve safe evidence and required rollback access.

## Production

[Stage SPEC](../../../../docs/src/talos/workers/admin.md) · [W-007 · #200](https://github.com/aRustyDev/MaPi/issues/200) · [W-008 · #201](https://github.com/aRustyDev/MaPi/issues/201)

<a id="task-admin-production-ack"></a>
### Require the production authenticated disposition and Owner settlement before responding

- **Sources** · [Stage SPEC](../../../../docs/src/talos/workers/admin.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Production. **Owner** · Admin and Recovery owners.
- **Depends on** · [Authority seal](authority-tasks.md#task-authority-production-seal).
- **Deliverable** · Require the production authenticated disposition and Owner settlement before responding.
- **Acceptance** · Drop Authority and Owner replies at each boundary. Same nonce resolves to one signed outcome or stays held, without replaying a secret.

<a id="task-admin-production-reconcile"></a>
### Reconcile unattended Admin intents with MaPi Owner

- **Sources** · [Unattended reconciliation #373](https://github.com/aRustyDev/MaPi/issues/373) · [Owner and Admin contract](../../../../docs/src/talos/workers/admin.md#service-binding-api-and-expected-callers).
- **Sequence** · Follow the operator-driven private rehearsal. Qualify before enabling unattended operation. **Owner** · MaPi Owner operates the reconciler, Admin exposes scoped resolution.
- **Depends on** · [Hosted replay](#task-admin-prototype-replay) and [sealed acknowledgment](#task-admin-production-ack) for the production receipt profile.
- **Deliverable** · A supported retry and operator-intervention path using the original nonce and a fresh restricted grant. Record retention cost and redacted status.
- **Acceptance** · Drop an internal acknowledgment, restart the owner and interrupt Authority. Exactly one terminal result settles the barrier after recovery. A delayed execution after cancellation creates no key, receipt or audit effect. An unresolved nonce remains fenced and visible to the operator. Record whether the approved cohort uses manual or unattended operation.

<a id="task-admin-production-handoff"></a>
### Versioned grant, intent, receipt and pending-operation readers for cutover and reversal

- **Sources** · [Stage SPEC](../../../../docs/src/talos/workers/admin.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Production. **Owner** · Admin and release owners.
- **Depends on** · [Acknowledgment](#task-admin-production-ack) and [Recovery gate](implementation-tasks.md#gate-recovery).
- **Deliverable** · Versioned grant, intent, receipt and pending-operation readers for cutover and reversal.
- **Acceptance** · Reconcile pending intents under hold and prove oldest supported reader handles post-cutover receipts without a duplicate effect.

<a id="task-admin-production-retire"></a>
### Retire prior facade and grants after overlap

- **Sources** · [Stage SPEC](../../../../docs/src/talos/workers/admin.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Production. **Owner** · Admin and release owners.
- **Depends on** · [Handoff](#task-admin-production-handoff) and [four-Worker reversal](implementation-tasks.md#task-release).
- **Deliverable** · Retire prior facade and grants after overlap.
- **Acceptance** · Account for pending operations, callers and rollback horizon before retiring each binding and verify old grant cannot mutate the new scope.
