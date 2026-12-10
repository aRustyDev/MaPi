# Talos Recovery implementation tasks

[Delivery plan](index.md) · [Feature tracks](feature-tracks.md) · [Temporary work](transitional-work.md) · [Production SPEC](../../../../docs/src/talos/workers/recovery.md)

These are proposed implementation and evidence tasks. Existing W-series plans own status. Every deployed Worker uses private exposure, commit-qualified names, environment-specific bindings and secrets, Repo/Commit/Branch provenance, Flagship-compatible rollout, logs, traces, metrics, Issues and protected Logpush to R2. Apply the Worker SPEC alert owners, diagnostic queries, runbook actions and staging fire-and-clear checks.

## PoC

[Stage SPEC](../phase/00-poc/workers/recovery.md) · [W-001 · #194](https://github.com/aRustyDev/MaPi/issues/194)

<a id="task-recovery-poc-witness"></a>
### Same-store rollback and restart witness with recorded fault and scope

- **Sources** · [Stage SPEC](../phase/00-poc/workers/recovery.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · PoC. **Owner** · Recovery fixture owner.
- **Depends on** · [Authority transaction](authority-tasks.md#task-authority-poc-transaction).
- **Deliverable** · Same-store rollback and restart witness with recorded fault and scope.
- **Acceptance** · Prove original key remains usable after aborted rotation, revoked key denies after restart and neighbor remains usable.

<a id="task-recovery-poc-retire"></a>
### Remove disposable witness data and controls

- **Sources** · [Stage SPEC](../phase/00-poc/workers/recovery.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · PoC. **Owner** · Recovery fixture owner.
- **Depends on** · [Witness](#task-recovery-poc-witness).
- **Deliverable** · Remove disposable witness data and controls.
- **Acceptance** · Retain redacted evidence and verify no synthetic credential or route is carried into the next candidate.

## Prototype

[Stage SPEC](../phase/01-prototype/workers/recovery.md) · [W-002 · #195](https://github.com/aRustyDev/MaPi/issues/195) · [W-003 · #196](https://github.com/aRustyDev/MaPi/issues/196) · [W-004 · #197](https://github.com/aRustyDev/MaPi/issues/197)

<a id="task-recovery-prototype-journal"></a>
### Synthetic journal, canonical delta and checkpoint fixtures for applied, rejected, cancelled and uncertain operations

- **Sources** · [Stage SPEC](../phase/01-prototype/workers/recovery.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Prototype. **Owner** · Recovery and Authority owners.
- **Depends on** · [Authority lifecycle](authority-tasks.md#task-authority-prototype-lifecycle).
- **Deliverable** · Synthetic journal, canonical delta and checkpoint fixtures for applied, rejected, cancelled and uncertain operations.
- **Acceptance** · A missing journal row cannot clear an owner barrier. Resolve the original nonce or hold after lost reply, restart and delayed-execute cancellation race.

<a id="task-recovery-prototype-retire"></a>
### Retire temporary reconstruction fixtures and grants

- **Sources** · [Stage SPEC](../phase/01-prototype/workers/recovery.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Prototype. **Owner** · Recovery test owner.
- **Depends on** · [Journal](#task-recovery-prototype-journal).
- **Deliverable** · Retire temporary reconstruction fixtures and grants.
- **Acceptance** · Retain canonical redacted samples and verified outcome, dispose only isolated test keys and account for all fixture holds.

## MVP

[Stage SPEC](../phase/02-mvp/workers/recovery.md) · [W-005 · #198](https://github.com/aRustyDev/MaPi/issues/198) · [W-006 · #199](https://github.com/aRustyDev/MaPi/issues/199)

<a id="task-recovery-mvp-slot"></a>
### Provision the isolated Recovery slot for the three-Worker manifest

- **Sources** · [MVP bindings and state](../phase/02-mvp/workers/recovery.md#callers-bindings-and-state).
- **Sequence** · MVP assembly, before W-005-B freezes deployments. **Owner** · Recovery owner.
- **Depends on** · [Prototype gate](implementation-tasks.md#gate-prototype).
- **Deliverable** · One private Recovery Worker with a synthetic target, separate Control namespace, artifact bucket, test keys and role-specific grants.
- **Acceptance** · Read back the actual version, bindings and isolated target assignment. Verify the stage operator can inspect its fixture and cannot address serving projects. Register the slot owner, heartbeat, archive and cleanup references.

<a id="task-recovery-mvp-drill"></a>
### Private staging Recovery, scoped target, Control DO, artifact store, test keys and optional Workflow transport

- **Sources** · [Stage SPEC](../phase/02-mvp/workers/recovery.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · MVP. **Owner** · Recovery owner.
- **Depends on** · [Recovery slot](#task-recovery-mvp-slot), [journal and codec fixtures](#task-recovery-prototype-journal) and designated isolated assignment.
- **Deliverable** · Private staging Recovery, scoped target, Control DO, artifact store, test keys and optional Workflow transport.
- **Acceptance** · Hold, inspect and resume only the designated fixture. Reject wrong target, stale writer, missing key and incomplete or conflicting checkpoint. Exercise reserve, local apply, seal and activate with dropped replies. Retry an indexed snapshot part, reject incomplete publication and hold a checkpoint predating the available tail. Resolve only the original operation. Verify the neighbor stays usable and serving Admin rejects drill receipts.

<a id="task-recovery-mvp-telemetry"></a>
### Recovery diagnostics and staging alert tests

- **Sources** · [Stage SPEC](../phase/02-mvp/workers/recovery.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · MVP. **Owner** · Recovery on-call.
- **Depends on** · [Drill](#task-recovery-mvp-drill).
- **Deliverable** · Recovery diagnostics and staging alert tests.
- **Acceptance** · Exercise REC-1, REC-2, TEL-1 and TEL-2 including missing probe, archive failure, owner action and clear. Confirm drill receipts cannot settle serving intents.

<a id="task-recovery-mvp-retire"></a>
### Drain isolated run IDs, pins and holds and retire per-run fixture grants

- **Sources** · [Stage SPEC](../phase/02-mvp/workers/recovery.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · MVP. **Owner** · Recovery owner.
- **Depends on** · [Drill](#task-recovery-mvp-drill), [telemetry proof](#task-recovery-mvp-telemetry) and retention of drill evidence.
- **Deliverable** · Drain isolated run IDs, pins and holds and retire per-run fixture grants.
- **Acceptance** · Reconcile each operation and preserve redacted proof. Keep the staging-only capability scoped until production replacement is qualified.

## Production

[Stage SPEC](../../../../docs/src/talos/workers/recovery.md) · [W-007 · #200](https://github.com/aRustyDev/MaPi/issues/200) · [W-008 · #201](https://github.com/aRustyDev/MaPi/issues/201)

<a id="task-recovery-production-genesis"></a>
### Signed project assignment, purpose-scoped preprovisioned key references and held genesis

- **Sources** · [Stage SPEC](../../../../docs/src/talos/workers/recovery.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Production. **Owner** · MaPi project operator, Security and Recovery owners.
- **Depends on** · [Journal](#task-recovery-prototype-journal) and [accepted W-006 disposition](implementation-tasks.md#gate-mvp) for formal W-007-A.
- **Deliverable** · Signed project assignment, purpose-scoped preprovisioned key references and held genesis.
- **Acceptance** · Validate assignment and keys before activation. Missing custody or wrong scope leaves project held. Record custody approvals and supported retention as open decisions.

<a id="task-recovery-production-policy"></a>
### Set the recovery policy and artifact contract before writing evidence

- **Sources** · [Acknowledgment classes](../../../../docs/src/talos/recovery-protocol.md#acknowledgments-and-retention) · [Artifact format](../../../../docs/src/talos/recovery-protocol.md#artifact-format-and-transport) · [W-007](https://github.com/aRustyDev/MaPi/issues/200).
- **Sequence** · W-007-A. **Owner** · Recovery authors the charter. Security verifies independent custody and readable key horizons. The release owner records the authorized cohort, fault model and recovery objectives.
- **Depends on** · [Accepted MVP disposition](implementation-tasks.md#gate-mvp) and [journal fixtures](#task-recovery-prototype-journal).
- **Deliverable** · Policy per acknowledgment class and versioned vectors for redo, encrypted parts, authenticated manifests and conditional heads. Record candidate checkpoint age, per-class minimum retention and held-scope rules in the drill charter.
- **Acceptance** · Record surviving record, writer, reader, custodian, horizon and replay for each class. Approve cohort, fault model and RPO/RTO for the drill. Exercise independent readers with bounded sizes, wrong scope/key and corrupt bytes before publishing a writer. Measure age from checkpoint covered UTC time. Specify receipt, tombstone, authenticated redo and key coverage through the newest acknowledgment, extended for live credentials, cursors, unsettled work, retry, rollback, audit and legal holds. Authorize the limits for the drill. The 30-day checkpoint age and 45-day evidence floor remain Production proposals until measured and approved.

<a id="task-recovery-production-seal"></a>
### Independent Control DO, immutable authenticated redo and ordered R2 head with reserve/seal/activate protocol

- **Sources** · [Stage SPEC](../../../../docs/src/talos/workers/recovery.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Production. **Owner** · Recovery owner.
- **Depends on** · [Genesis](#task-recovery-production-genesis), [fault and custody policy](#task-recovery-production-policy) and [Authority key references](authority-tasks.md#task-authority-production-custody).
- **Deliverable** · Independent Control DO, immutable authenticated redo and ordered R2 head with reserve/seal/activate protocol.
- **Acceptance** · Inject faults around append, head update and activation. Reconcile the same ID using independent evidence or hold. Check exact operation, digest and predecessor CAS under retry. Replaying an older activation leaves later holds intact. Retain signed terminal receipts for the restore drill.

<a id="task-recovery-production-epoch"></a>
### Qualify bootstrap, epoch activation and logical retirement

- **Sources** · [F11 ownership](../../../../docs/src/talos/recovery-protocol.md#f11-project-bootstrap-and-epoch-ownership) · [Authority target](../../../../docs/src/talos/workers/authority.md#recovery-and-epoch-target).
- **Sequence** · W-007-B. **Owner** · Recovery, Authority, Security and MaPi project operator.
- **Depends on** · [Integrated Authority seal](authority-tasks.md#task-authority-production-seal).
- **Deliverable** · Isolated project with verified assignment, signed key manifest and independently retained epoch receipts.
- **Acceptance** · Keep genesis held until schema, mapping and head agree and separate reopen approval arrives. Activate new signing and cursor versions, lose the reply and resolve the original ID. Prove retained readers work, premature retirement refuses, and replay of a sealed retirement cannot reactivate an old reference.

<a id="task-recovery-production-restore"></a>
### Indexed snapshot and replacement-primary Workflows with exact checkpoint and continuous tail

- **Sources** · [Stage SPEC](../../../../docs/src/talos/workers/recovery.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Production. **Owner** · Recovery and Authority owners.
- **Depends on** · [Epoch drill](#task-recovery-production-epoch), [Authority target](authority-tasks.md#task-authority-production-target) and [sealed Admin dispositions](admin-tasks.md#task-admin-production-ack).
- **Deliverable** · Indexed snapshot and replacement-primary Workflows with exact checkpoint and continuous tail.
- **Acceptance** · Reject gaps, corrupt bytes, conflicting parts, expired evidence and inaccessible epochs. Retry an interrupted part and publish one complete manifest. Restore the post-backup revoke, narrow rotation and cancellation tombstone. Both old keys deny, the successor permits only the retained scope and delayed cancelled work has zero effects. Compare independent receipts, neighbor and target attestation. Resolve a lost route-generation CAS reply by readback. Require fresh approval for this target and hold generation. Measure detection/fence to verified reopen within 60 minutes with zero lost acknowledged access changes.

<a id="task-recovery-production-retention"></a>
### Acknowledgment class custody and lifecycle register with writer, reader, retention, key custodian, replay and approved RPO/RTO

- **Sources** · [Stage SPEC](../../../../docs/src/talos/workers/recovery.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · W-007-B before recovery disposition. W-008 uses the approved bounds. **Owner** · Recovery runs the proof, Security verifies custody and key readability, and an independent reviewer attests the replay. The release owner records the approved cohort and supported limits.
- **Depends on** · [W-007-A policy](#task-recovery-production-policy), [genesis](#task-recovery-production-genesis), and [replacement-primary restore](#task-recovery-production-restore) on selected stores and cohort.
- **Deliverable** · Acknowledgment class custody and lifecycle register with writer, reader, retention, key custodian, replay and approved RPO/RTO.
- **Acceptance** · Restore from the oldest eligible authenticated base. Verify continuous tail, readable keys and receipt/tombstone retention through the newest acknowledgment, and read back actual retention and hold settings. Prove zero lost acknowledged access-affecting changes and verified reopen within 60 minutes for the approved single-primary-loss scope. Test an older base, a gap and an unreadable epoch and keep the affected scope held. Record the supported limit, retained horizons, independent evidence, owner approval and a later usable base before dependent pruning. [Recovery #200](https://github.com/aRustyDev/MaPi/issues/200) · [Handoff and retirement #201](https://github.com/aRustyDev/MaPi/issues/201)

<a id="task-recovery-production-retire"></a>
### Retire staging controls, disposable replacement primary and old recovery epochs

- **Sources** · [Stage SPEC](../../../../docs/src/talos/workers/recovery.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Production. **Owner** · Recovery and Security owners.
- **Depends on** · [Retention proof](#task-recovery-production-retention) and [release](implementation-tasks.md#task-release) for shared rollback assets. Isolated targets can retire once drill evidence is retained and references clear.
- **Deliverable** · Retire staging controls, disposable replacement primary and old recovery epochs.
- **Acceptance** · Reconcile runs and holds, retain signed evidence and key references through approved horizons, revoke fixture access and prove it cannot affect production.
