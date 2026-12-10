# Talos Authority implementation tasks

[Delivery plan](index.md) · [Feature tracks](feature-tracks.md) · [Temporary work](transitional-work.md) · [Production SPEC](../../../../docs/src/talos/workers/authority.md)

These are proposed implementation and evidence tasks. Existing W-series plans own status. Every deployed Worker uses private exposure, commit-qualified names, environment-specific bindings and secrets, Repo/Commit/Branch provenance, Flagship-compatible rollout, logs, traces, metrics, Issues and protected Logpush to R2. Apply the Worker SPEC alert owners, diagnostic queries, runbook actions and staging fire-and-clear checks.

## PoC

[Stage SPEC](../phase/00-poc/workers/authority.md) · [W-001 · #194](https://github.com/aRustyDev/MaPi/issues/194)

<a id="task-authority-poc-pin"></a>
### Pin source, schema, compiler, native oracle, Worker artifact and profile

- **Sources** · [Stage SPEC](../phase/00-poc/workers/authority.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · PoC. **Owner** · Authority build owner.
- **Depends on** · None.
- **Deliverable** · Pin source, schema, compiler, native oracle, Worker artifact and profile.
- **Acceptance** · Rebuild the selected native and Wasm artifacts from the recorded source, schema, SDK, toolchain and optimizer inputs. Match their digests and distinguish the tagged edition from its license-bearing child. Record the private-staging decision and the outstanding production adoption decision. The six-operation comparison runs after the fixture exists. If selecting an optimized Linux release build, verify the runner archive checksum, Go input/output digests, SDK/workerd parity and package dry-run size. [Build portability #421](https://github.com/aRustyDev/MaPi/issues/421) [Edition evidence](https://github.com/aRustyDev/MaPi/pull/562) · [Adoption scope](https://github.com/aRustyDev/MaPi/issues/141#issuecomment-7402681084)

<a id="task-authority-poc-transaction"></a>
### Project SQLite DO and synthetic two-project lifecycle harness

- **Sources** · [Stage SPEC](../phase/00-poc/workers/authority.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · PoC. **Owner** · Authority owner.
- **Depends on** · [Pin](#task-authority-poc-pin).
- **Deliverable** · Project SQLite DO and synthetic two-project lifecycle harness.
- **Acceptance** · Issue and rotate with one-time secret behavior, deny a fresh revoked key, inject failure between successor insert and predecessor retire, and verify rollback, isolation and same-store restart.

<a id="task-authority-poc-wire"></a>
### Compare native and Worker wire behavior

- **Sources** · [W-001 acceptance](https://github.com/aRustyDev/MaPi/issues/194) · [PoC Authority SPEC](../phase/00-poc/workers/authority.md).
- **Sequence** · W-001-B. **Owner** · Authority build owner.
- **Depends on** · [Two-project harness](#task-authority-poc-transaction) and [synthetic caller](admin-tasks.md#task-admin-poc-caller).
- **Deliverable** · Redacted native/Worker results for the generated SDK and HTTP fixtures on the pinned profile.
- **Acceptance** · Compare issue, list, detail, verify, rotate and revoke. With redirects disabled, record exact status and error envelopes for wrong method, trailing and doubled slash. Unadvertised variants cause zero mutation. Record matched historic results by method, pin and project and exercise any uncovered case.

<a id="task-authority-poc-retire"></a>
### Retire run-owned local tokens, routes and disposable state

- **Sources** · [Stage SPEC](../phase/00-poc/workers/authority.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · PoC. **Owner** · Experiment owner.
- **Depends on** · [Wire comparison](#task-authority-poc-wire), [restart witness](recovery-tasks.md#task-recovery-poc-witness) and [observations](jobs-tasks.md#task-jobs-poc-observe) before disposing of shared fixture state.
- **Deliverable** · Retire run-owned local tokens, routes and disposable state.
- **Acceptance** · Preserve redacted pin, fault point and results. Verify fixture credentials and storage have no retained caller before deletion. Record child exit status across restart and preserve parity assertions if the local Wrangler shutdown trace recurs. [Local harness follow-up #245](https://github.com/aRustyDev/MaPi/issues/245)

## Prototype

[Stage SPEC](../phase/01-prototype/workers/authority.md) · [W-002 · #195](https://github.com/aRustyDev/MaPi/issues/195) · [W-003 · #196](https://github.com/aRustyDev/MaPi/issues/196) · [W-004 · #197](https://github.com/aRustyDev/MaPi/issues/197)

<a id="task-authority-prototype-lifecycle"></a>
### Atomic lifecycle, requester/digest-bound receipt, nonce journal and scoped audit

- **Sources** · [Stage SPEC](../phase/01-prototype/workers/authority.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Prototype. **Owner** · Authority owner.
- **Depends on** · [W-001](implementation-tasks.md#gate-poc).
- **Deliverable** · Atomic lifecycle, requester/digest-bound receipt, nonce journal and scoped audit.
- **Acceptance** · Race rotations and verify one successor, immediate predecessor denial and a receipt readable only by the initiating principal on the prepared branch. Issue replay returns the same ID and Location without a secret. A changed requester or normalized input conflicts. Fresh repeated revoke conflicts, while original-nonce lookup returns its terminal disposition. Inject audit failure and restart after a lost reply. Verify one durable effect and unchanged neighbor. [F02–F04](../../../../docs/src/talos/service-contracts.md#contract-acceptance-by-flow)

<a id="task-authority-prototype-inventory"></a>
### Scoped list/detail projections with project and filter-bound authenticated cursors

- **Sources** · [Stage SPEC](../phase/01-prototype/workers/authority.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Prototype. **Owner** · Authority owner.
- **Depends on** · [W-001](implementation-tasks.md#gate-poc).
- **Deliverable** · Scoped list/detail projections with project and filter-bound authenticated cursors.
- **Acceptance** · With timestamps opposing key IDs, match exact IDs across size-two pages under network, actor and status filters. Include eligible unused and revoked keys, absent usage, empty success without a next cursor and scoped absence for foreign detail. Reject status without actor, changed filters/project or a stale fence. No read returns a secret. [W-003 fixtures](https://github.com/aRustyDev/MaPi/issues/196)

<a id="task-authority-prototype-expiry"></a>
### Trusted-time synchronous expiry and optional version-guarded direct-only usage maintenance

- **Sources** · [Stage SPEC](../phase/01-prototype/workers/authority.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Prototype. **Owner** · Authority owner.
- **Depends on** · [Hosted Admin replay (W-002-C)](admin-tasks.md#task-admin-prototype-replay) and [inventory (W-003-B)](#task-authority-prototype-inventory) for W-004 qualification. Synchronous expiry implementation can start against local rows.
- **Deliverable** · Trusted-time synchronous expiry and optional version-guarded direct-only usage maintenance.
- **Acceptance** · Hold an alarm across expiry and revoke, restart and release it. Both keys deny. An eligible control updates, missing rows stay absent and the neighbor remains unchanged. For the optional direct fixture, record object lifetime through an injected scheduling failure so a reset counter cannot pass the test. Measure automatic hosted alarm delivery and overhead only if that profile is retained. [W-004](https://github.com/aRustyDev/MaPi/issues/197) · [Local counter #548](https://github.com/aRustyDev/MaPi/issues/548)

<a id="task-authority-prototype-policy"></a>
### Model the machine route and resource-owner decision

- **Sources** · [Machine feature track](feature-tracks.md#machine-admission-and-maintenance) · [Prototype machine cases](../phase/01-prototype/f-003-machine-request.md).
- **Sequence** · Prototype, synthetic fixture. **Owner** · Authority and MaPi resource owner.
- **Depends on** · [Lifecycle](#task-authority-prototype-lifecycle).
- **Deliverable** · Two-project verifier, local policy adapter and resource-handler counter.
- **Acceptance** · The same resource ID in two projects resolves within the selected project. Stale generation, an explicit policy denial and an unavailable decision each produce zero handler starts. Preserve distinct denied/unavailable verdicts and retire the test adapter with the other fault controls.

<a id="task-authority-prototype-retire"></a>
### Retire clock overrides, fault routes, test permissions and seeded state

- **Sources** · [Stage SPEC](../phase/01-prototype/workers/authority.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Prototype. **Owner** · Authority test owner.
- **Depends on** · [Policy fixture](#task-authority-prototype-policy), [expiry](#task-authority-prototype-expiry) and [Admin replay](admin-tasks.md#task-admin-prototype-replay).
- **Deliverable** · Retire clock overrides, fault routes, test permissions and seeded state.
- **Acceptance** · Resolve outstanding intents, retain safe evidence and verify no test controls or credentials enter the promoted package.

## MVP

[Stage SPEC](../phase/02-mvp/workers/authority.md) · [W-005 · #198](https://github.com/aRustyDev/MaPi/issues/198) · [W-006 · #199](https://github.com/aRustyDev/MaPi/issues/199)

<a id="task-authority-mvp-bindings"></a>
### Private `TALOS_VERIFY`, `TALOS_MACHINE_GATE` and `TALOS_MANAGEMENT` with project-owned SQLite and purpose-scoped keys

- **Sources** · [Stage SPEC](../phase/02-mvp/workers/authority.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · MVP. **Owner** · Authority and MaPi ingress owners.
- **Depends on** · [Prototype gate](implementation-tasks.md#gate-prototype) and [common contract fixtures](implementation-tasks.md#task-wire-contract). The Admin facade can be assembled in parallel.
- **Deliverable** · Private `TALOS_VERIFY`, `TALOS_MACHINE_GATE` and `TALOS_MANAGEMENT` with project-owned SQLite and purpose-scoped keys.
- **Acceptance** · Verify the three distinct caller capabilities and project mapping with private contract fixtures. Staging exercises current and retained signing/cursor keys, wrong-purpose or absent references and refusal to retire a version needed by a credential, cursor or image. Verify the machine paths make zero usage writes. Record deployed identities at [W-005-B](implementation-tasks.md#task-deployment).

<a id="task-authority-mvp-admission"></a>
### Current-primary final eligibility and owner dispatch fence on the selected route

- **Sources** · [Stage SPEC](../phase/02-mvp/workers/authority.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · MVP. **Owner** · Authority and MaPi resource owners.
- **Depends on** · [Bindings](#task-authority-mvp-bindings), [Prototype policy fixture](#task-authority-prototype-policy) and [scoped Keto oracle #205](https://github.com/aRustyDev/MaPi/issues/205).
- **Deliverable** · Current-primary final eligibility and owner dispatch fence on the selected route.
- **Acceptance** · Hold before final check, acknowledge revoke and release. Fresh and held requests deny with zero handler starts. Expire during an await and prove outages fail closed and neighbor remains usable. Check a previously admitted completion, ambiguous credentials, missing trusted network evidence and a changed route/permission generation. Record handler starts and durable effects separately on the selected resource route.

<a id="task-authority-mvp-observe"></a>
### Candidate-specific runtime, audit, redaction and alert evidence

- **Sources** · [Stage SPEC](../phase/02-mvp/workers/authority.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · MVP. **Owner** · Authority on-call and independent observer.
- **Depends on** · [Load rehearsal](implementation-tasks.md#task-load-prep), [W-005-D](implementation-tasks.md#gate-commitment) and approved window for live capture.
- **Deliverable** · Candidate-specific runtime, audit, redaction and alert evidence.
- **Acceptance** · Observe issue, rotate and revoke audit with tracing disabled. Exercise AUTH-1, AUTH-2, TEL-1 and TEL-2 fire and clear against current-primary dependencies. Repeat Control loss/restoration and the stale-writer probes when the production graph adds live Recovery. Measure the W-006 profile with independently attributable held-revocation probes. Separate local relay timing, process RSS and scratch-toolchain diagnostics from the exact hosted isolate observation. [Diagnostic issue scopes](../delivery-roadmap/index.md#existing-issues-and-qualification-scope)

<a id="task-authority-mvp-retire"></a>
### Drain temporary compatibility bindings, evidence routes and load fixtures

- **Sources** · [Stage SPEC](../phase/02-mvp/workers/authority.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · MVP. **Owner** · Authority and release owners.
- **Depends on** · [Admission](#task-authority-mvp-admission) and [run closeout](implementation-tasks.md#task-load-closeout) for fixture cleanup on every outcome. Removal of the shared compatibility bridge also waits for the last live/fallback caller.
- **Deliverable** · Drain temporary compatibility bindings, evidence routes and load fixtures.
- **Acceptance** · Reconcile pending intent and retain rollback evidence. Revoke run-owned grants and demonstrate no remaining callers before removing a bridge.

## Production

[Stage SPEC](../../../../docs/src/talos/workers/authority.md) · [W-007 · #200](https://github.com/aRustyDev/MaPi/issues/200) · [W-008 · #201](https://github.com/aRustyDev/MaPi/issues/201)

<a id="task-authority-production-custody"></a>
### Purpose-scoped signing and cursor epochs, assignment, manifests and retained readers

- **Sources** · [Stage SPEC](../../../../docs/src/talos/workers/authority.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Production. **Owner** · Authority and Security owners.
- **Depends on** · [Lifecycle](#task-authority-prototype-lifecycle) and [held genesis](recovery-tasks.md#task-recovery-production-genesis).
- **Deliverable** · Purpose-scoped signing and cursor epochs, assignment, manifests and retained readers.
- **Acceptance** · Verify provisioned key references against signed purpose, environment and tenant assignment, test retained verification readers and reject missing references. Use these inputs to build the seal. Qualify ambiguous activation, retirement and oldest-checkpoint reads against the running protocol in the [epoch drill](recovery-tasks.md#task-recovery-production-epoch).

<a id="task-authority-production-seal"></a>
### Reserve, apply, seal and activate protocol and live eligibility fence

- **Sources** · [Stage SPEC](../../../../docs/src/talos/workers/authority.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Production. **Owner** · Authority and Recovery owners.
- **Depends on** · [Custody](#task-authority-production-custody), [Recovery seal](recovery-tasks.md#task-recovery-production-seal) and [MVP gate](implementation-tasks.md#gate-mvp).
- **Deliverable** · Reserve, apply, seal and activate protocol and live eligibility fence.
- **Acceptance** · Drop reserve, local commit response, seal and activation replies separately. Prove one disposition or continued hold. During a reservation, positive verification, final dispatch and inventory are fenced. Re-read live scope/time on return from Control, and have the resource owner repeat the final gate after any further await. Distinguish held-before-gate denial from an earlier admitted completion. Reject stale writers and remeasure gate latency and write blackout.

<a id="task-authority-production-target"></a>
### Implement the private snapshot, restore and attestation target

- **Sources** · [Recovery and epoch target](../../../../docs/src/talos/workers/authority.md#recovery-and-epoch-target) · [Artifact transport](../../../../docs/src/talos/recovery-protocol.md#artifact-format-and-transport).
- **Sequence** · W-007-B. **Owner** · Authority.
- **Depends on** · [Authority seal](#task-authority-production-seal) and [artifact vectors](recovery-tasks.md#task-recovery-production-policy).
- **Deliverable** · Method-scoped source pin, bounded indexed reads and fenced apply/attest endpoints for Recovery.
- **Acceptance** · Reject a wrong target or expired grant before effects. Persist each chunk digest with its restore cursor. Retrying identical bytes is idempotent and conflicting bytes hold the target. Attest the highest restored sequence, schema, state digest, receipts and exact target before any routing change. Verify Workflow history contains only references and step results.

<a id="task-authority-production-outbox"></a>
### Transactional outbox of canonical redacted bytes and stable scoped IDs

- **Sources** · [Stage SPEC](../../../../docs/src/talos/workers/authority.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Production. **Owner** · Authority owner.
- **Depends on** · [Lifecycle](#task-authority-prototype-lifecycle), [seal](#task-authority-production-seal) and [event contract](jobs-tasks.md#task-jobs-prototype-contract).
- **Deliverable** · Transactional outbox of canonical redacted bytes and stable scoped IDs.
- **Acceptance** · Commit canonical bytes, stable scoped ID and withheld outbox with the local mutation. Release only after matching activation. Retry unknown sends with the original bytes. Implement the operator-only expected/reconcile methods with bounded high-water pagination. Reject foreign or wrong-digest confirmation and retain until independent signature verification and retention clearance. [Maintenance contract](../../../../docs/src/talos/workers/authority.md#audit-event-v1)

<a id="task-authority-production-release"></a>
### Single-writer handoff and compatible receipt, schema, alarm and replay readers

- **Sources** · [Stage SPEC](../../../../docs/src/talos/workers/authority.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Production. **Owner** · Authority and release owners.
- **Depends on** · [Recovery gate](implementation-tasks.md#gate-recovery) and [Jobs reconciliation](jobs-tasks.md#task-jobs-production-reconcile) and [Jobs alert proof](jobs-tasks.md#task-jobs-production-telemetry).
- **Deliverable** · Single-writer handoff and compatible receipt, schema, alarm and replay readers.
- **Acceptance** · Hold the movement unit, reconcile in-flight operations and reject retired writers. A revoke acknowledged after cutover still denies after reversal, with the neighbor isolated.

<a id="task-authority-production-retire"></a>
### Retire predecessor routes, readers and signing epochs in stages

- **Sources** · [Stage SPEC](../../../../docs/src/talos/workers/authority.md) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)
- **Sequence** · Production. **Owner** · Authority and Security owners.
- **Depends on** · [Four-Worker release rehearsal](implementation-tasks.md#task-release) including post-cutover reversal, plus the retention and reference checks below.
- **Deliverable** · Retire predecessor routes, readers and signing epochs in stages.
- **Acceptance** · Confirm pending operations, supported restore/retry and rollback horizons and key references have cleared before revocation or destruction. Preserve required audit and receipts.
