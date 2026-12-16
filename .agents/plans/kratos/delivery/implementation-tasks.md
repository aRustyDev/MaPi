# Kratos delivery tasks and gates

[Release cuts](index.md#release-cuts) · [Feature tracks](feature-tracks.md) · [Wasm qualification tasks](wasm-qualification.md) · [Temporary work](transitional-work.md) · [Existing stage index](../phase/INDEX.md)

These are planning records. The existing W-series and issue owners retain their status. Owner means the responsible capability unless an individual is documented in the stage record.


<a id="worker-stage-tasks"></a>
## Worker tasks by stage

Each cell links to its independently verifiable task. Reader deployment is conditional on selection. The stage sheets also contain operating and retirement tasks. The aggregate tasks and gates below remain the release-level joins.

The PoC Edge, Courier and Reader records establish shared stock oracles. Prototype work implements local contracts and can reuse accepted 0003–0005 evidence at compatible pins. MVP work qualifies the private candidate and carries forward 0006 and 0008 evidence at its accepted scope. Production work qualifies the final authority, recovery and release profile. Each Reader task is a shared oracle or conditional implementation. Its production task applies only when the Reader is retained. No cell claims that the proposed split Workers have already been deployed.

| Worker | PoC | Prototype | Private MVP | Production |
| --- | --- | --- | --- | --- |
| Edge | [Poc](tasks/poc.md#task-poc-edge) | [Prototype](tasks/prototype.md#task-prototype-edge) | [Mvp](tasks/mvp.md#task-mvp-edge) | [Production](tasks/production.md#task-production-edge) |
| Browser Session | [Poc](tasks/poc.md#task-poc-browser-session) | [Prototype](tasks/prototype.md#task-prototype-browser-session) | [Mvp](tasks/mvp.md#task-mvp-browser-session) | [Production](tasks/production.md#task-production-browser-session) |
| Engine | [Poc](tasks/poc.md#task-poc-engine) | [Prototype](tasks/prototype.md#task-prototype-engine) | [Mvp](tasks/mvp.md#task-mvp-engine) | [Production](tasks/production.md#task-production-engine) |
| Password Verifier | [Poc](tasks/poc.md#task-poc-password-verifier) | [Prototype](tasks/prototype.md#task-prototype-password-verifier) | [Mvp](tasks/mvp.md#task-mvp-password-verifier) | [Production](tasks/production.md#task-production-password-verifier) |
| Courier | [Poc](tasks/poc.md#task-poc-courier) | [Prototype](tasks/prototype.md#task-prototype-courier) | [Mvp](tasks/mvp.md#task-mvp-courier) | [Production](tasks/production.md#task-production-courier) |
| Control | [Poc](tasks/poc.md#task-poc-control) | [Prototype](tasks/prototype.md#task-prototype-control) | [Mvp](tasks/mvp.md#task-mvp-control) | [Production](tasks/production.md#task-production-control) |
| Live Session Reader | [Poc](tasks/poc.md#task-poc-live-session-reader) | [Prototype](tasks/prototype.md#task-prototype-live-session-reader) | [Mvp](tasks/mvp.md#task-mvp-live-session-reader) | [Production](tasks/production.md#task-production-live-session-reader) |

| Cross-cutting tasks | PoC | Prototype | Private MVP | Production |
| --- | --- | --- | --- | --- |
| Operations | [Poc](tasks/poc.md#task-poc-operations) | [Prototype](tasks/prototype.md#task-prototype-operations) | [Mvp](tasks/mvp.md#task-mvp-operations) | [Production](tasks/production.md#task-production-operations) |
| Retirement | [Poc](tasks/poc.md#task-poc-retirement) | [Prototype](tasks/prototype.md#task-prototype-retirement) | [Mvp](tasks/mvp.md#task-mvp-retirement) | [Production](tasks/production.md#task-production-retirement) |

<a id="task-runtime"></a>
## Establish the runtime and transactional baseline

- **Sources** · [Runtime track](feature-tracks.md#track-runtime) · [0001](../phase/0001-stock-contract/SPEC.md) · [0002](../phase/0002-runtime-poc/SPEC.md)
- **Depends on** · None. **Owner** · Kratos Engine and verifier build owner.
- **Deliverable** · Pinned native oracle, Go/Wasm, schema, PostgreSQL adapter, native verifier and synthetic harness.
- **Acceptance** · Compare stock password flows, prove rollback, cancellation and restart on both bounded PostgreSQL and SQLite DO fixtures, preserve encoded Argon2 cost and record artifact identity and resource measurements.

<a id="gate-poc"></a>
## PoC compatibility gate

- **Sources** · [PoC milestone](../milestone/00-poc.md) · [0002](../phase/0002-runtime-poc/SPEC.md)
- **Depends on** · [Runtime](#task-runtime), the [PoC browser/session](tasks/poc.md#task-poc-browser-session), [Edge](tasks/poc.md#task-poc-edge), [Courier oracle](tasks/poc.md#task-poc-courier), [Reader oracle](tasks/poc.md#task-poc-live-session-reader) and [Control receipt inventory](tasks/poc.md#task-poc-control), plus [operating checks](tasks/poc.md#task-poc-operations) for each deployed Worker. **Blocks** · Claims of compatible scoped prototype for a changed pin.
- **Pass** · Exact stock and workerd comparison, transactional outcomes and reproducible package evidence. Existing 0001 evidence is scoped to its pin. Outstanding 0002 probes remain open.

<a id="task-ownership"></a>
## Establish identity ownership and scope

- **Sources** · [Identity track](feature-tracks.md#track-identity) · [0003](../phase/0003-identity-ownership/SPEC.md)
- **Depends on** · [Runtime transaction and verifier handoff](#task-runtime) and the stock oracle. Work on an evidenced bounded pin may proceed while remaining 0002 measurement probes stay open. Requalify affected assumptions on a changed pin. **Owner** · Engine and operator authority.
- **Deliverable** · Scoped owner binding, schema/version checks, idempotent provision receipt and private owner lookup.
- **Acceptance** · Two projects reject foreign owners and schemas. An identical provision retry returns the same receipt, and a changed payload conflicts.

<a id="task-browser"></a>
## Prove browser and session contracts

- **Sources** · [Browser](feature-tracks.md#track-browser) · [Session](feature-tracks.md#track-session) · [0004](../phase/0004-browser-contract/SPEC.md) · [0005](../phase/0005-live-session-contract/SPEC.md)
- **Depends on** · [Ownership](#task-ownership). **Owner** · Browser & Session.
- **Deliverable** · Retained frontend, scoped flow and handoff, live WhoAmI, logout intent and final fence.
- **Acceptance** · Reject foreign origin, copied flow, bad CSRF and stale or unavailable authority. Commit session before handle and demonstrate immediate denial after revocation with an unaffected neighbor.

<a id="gate-prototype"></a>
## Prototype local contract gate

- **Sources** · [Prototype milestone](../milestone/01-prototype.md)
- **Depends on** · [Ownership](#task-ownership), [Browser/session](#task-browser), [Verifier integration](tasks/prototype.md#task-prototype-password-verifier) and [operating checks](tasks/prototype.md#task-prototype-operations) for each deployed Worker. The optional Reader and synthetic journal/Courier experiments have their own acceptance and are not prerequisites for unrelated local browser work. **Blocks** · Hosted claim for the changed adapter.
- **Pass** · Local scope, browser and session cases match stock and retained frontend. Carry forward 0003–0005 only for their exact prior evidence.

<a id="task-private"></a>
## Pin the private deployment (0006)

- **Sources** · [0006 private staging prerequisites](../phase/0006-private-staging/PLAN.md#prerequisites)
- **Depends on** · Bounded [0002 runtime](#task-runtime), [0003 ownership](#task-ownership), the recorded private staging decision and a known rollback target. This can overlap local browser work.
- **Acceptance** · Read back the serving build, assets, binding targets, database roles and schema in both authorized lanes. Record the previous verified composition and a clean synthetic window.

<a id="task-hosted"></a>
## Qualify the hosted browser (0007)

- **Sources** · [0006 private candidate](../phase/0006-private-staging/SPEC.md) · [0007 browser](../phase/0007-hosted-browser/SPEC.md)
- **Depends on** · [Pinned 0006 deployment](#task-private) and [local browser and session evidence](#gate-prototype). The two-origin baseline can qualify the browser binding needed for hosted 0014 while the remaining hosted browser cases proceed.
- **Deliverable and acceptance** · Record serving versions, bindings, roles, route scope and exact assets on both lanes. Exercise allowed and denied browser cases under those pins and read back cleanup. Retain an independent result for each adopted journey.

<a id="task-operator"></a>
## Qualify private operator reads

- **Sources** · [0008 operator reads](../phase/0008-operator-reads/SPEC.md)
- **Depends on** · [Ownership](#task-ownership), [local session](#task-browser) and the [0006 private candidate](#task-private). Operator tests can run independently of the 0007 hosted browser matrix.
- **Deliverable and acceptance** · With the projected read grant, two projects reject foreign scopes and cursors. Equal timestamps and identities with zero sessions paginate without credential disclosure.

<a id="task-journal-foundation"></a>
## Build the isolated journal protocol foundation

- **Sources** · [Engine production contract](../../../../docs/src/kratos/workers/engine.md#production) · [Control production contract](../../../../docs/src/kratos/workers/control.md#production) · [Courier settlement](../../../../docs/src/kratos/workers/courier.md#delivery-settlement-and-dead-letter-handling) · [W-010 / #229](https://github.com/aRustyDev/MaPi/issues/229).
- **Depends on** · [Prototype Control fixture](tasks/prototype.md#task-prototype-control), [Engine ownership](tasks/prototype.md#task-prototype-engine), [Courier job fixture](tasks/prototype.md#task-prototype-courier) and [browser/session fixture](tasks/prototype.md#task-prototype-browser-session). W-009 and authorization for the loss topology gate the hosted recovery rehearsal, not isolated protocol development. **Owner** · Engine and Control capability owners; independent custody owner remains open.
- **Deliverable** · An isolated held-lane implementation of the versioned Engine mutation/receipt/encrypted outbox, B25 append, B26 admission, B12 recovery command, Engine-only B27 pages and Control-owned B28 state, with synthetic session and job records and checkpoint/key fixtures.
- **Acceptance** · Independently read back ordered scoped records and checkpoint; prove same-operation retry, conflicting append, a gap and lost commit/append reply leave a recoverable receipt or a held lane. Reject B27 reads from the Workflow, ordinary or stale writer and foreign lane. Record exact contracts, fixture identities and key ownership. This is a development prerequisite, not the stronger acknowledgment or the 0016 recovery acceptance.
- **Blocks** · [Production Courier integration](tasks/production.md#task-production-courier) and full [journal qualification](#task-journal).

<a id="task-journal"></a>
## Qualify independent acknowledgment and replay

- **Selected design, qualification open** · Use a separate private journal deployment for production. Keep co-location for the isolated protocol foundation. Verify independent release grants, custody and the declared fault model. [ADR 0013](../adrs/0013-journal-deployment-isolation.md)
- **Sources** · [Journal track](feature-tracks.md#track-journal) · [Control custody](../../../../docs/src/kratos/workers/control.md#recovery-journal-and-acknowledgment-matrix)
- **Depends on** · [Protocol foundation](#task-journal-foundation), [production Courier integration](tasks/production.md#task-production-courier), [Browser/session](#task-browser) and the durable job/settlement fixture from [Courier](#task-courier) for full session and delivery coverage. Outbox and signing fixtures can start with the Engine transaction and lane contract. **Owner** · Engine and Control, with independent key custodian.
- **Deliverable** · Scoped ordered encrypted outbox, a separate private deployment with independent append/admission/replay and retained checkpoint/key coverage for all identity writes and the covered session issuance/revocation and courier enqueue/terminal dispositions.
- **Acceptance** · Test duplicate/conflicting append, sequence gap, lost commit and append replies, missing key, crash and replay restart. Exercise B12 command replay and receipt readback after a lost result. Verify that B27 denies a Workflow, a stale writer and a foreign lane even with a valid operation reference. Independently read back journal and Workflow release grants. Verify the Workflow deployment cannot reach or rebind B28, and only authorized journal principals can change holds or state. Compare the restoring Engine’s applied receipts to the sealed sequence. Keep the affected scope held whenever continuity is unproven.

<a id="task-courier"></a>
## Qualify courier delivery

- **Sources** · [Courier track](feature-tracks.md#track-courier) · [0013](../phase/0013-courier-delivery/SPEC.md)
- **Depends on** · [Ownership](#task-ownership), the local browser contract (0004) and durable Engine job state. Hosted sends also require 0006 and approved project, sender and recipient. **Owner** · Courier and Engine.
- **Deliverable** · Scoped sweep, Queue, lease, fenced settlement and provider policy.
- **Hosted qualification open** · Courier, Engine and sender release owners verify one active sender, the actual provider submission boundary and the old sender's drain. Prove zero submissions from a paused sender after lease expiry and zero resubmissions after a lost provider reply. Verify the original outcome or durable parking. [Approved private MVP policy](../../../../docs/src/adrs/kratos/0007-courier-leases-and-queue-settlement.md) · [0013 acceptance](../phase/0013-courier-delivery/SPEC.md#observable-behavior)
- **Acceptance** · Exercise duplicate/lost wakeup, lease expiry, provider accepted-but-response-lost, suspension and DLQ. Interrupt the consumer before egress and after provider acceptance, then expire its lease. Verify the durable dispatch reference forces reconciliation or parking. Confirm a single canonical outcome and receipt before ack. Production acknowledgment also depends on [journal](#task-journal).

<a id="gate-email"></a>
## Approve and qualify account journeys

- **Selected design, qualification open** · Use one Engine transaction for each supported redemption, state change and receipt where stock parity permits. Qualify staged stock writes with durable progress and owner readback where required. Establish invitation activation independently of reset. [ADR 0012](../adrs/0012-account-code-authorization.md)
- **Reset ownership** · Qualify Option 1’s proposed organization-scoped credential owner for enrolled shared accounts. Verify freshness denial at a disconnected sibling, isolation, racing admission and recovery of the original reset after partial completion. [ADR 0014 experiments](../adrs/0014-sibling-project-password-reset.md#qualification-experiments) · [Gap register](../../../../docs/reports/kratos/adr-gap-register.md#finding-sibling-reset)
- **Sources** · [Account track](feature-tracks.md#track-account) · [0014](../phase/0014-account-recovery/SPEC.md) · [MVP milestone](../milestone/02-mvp.md)
- **Depends on** · For local fixtures, [prototype session](#gate-prototype). For hosted acceptance, the [0007 representative browser baseline](#task-hosted), [0013 sender evidence](#task-courier), the recorded #147 journey matrix and approved sender policy. **Blocks** · Pilot email journeys.
- **Pass** · Activation consumes the invitation once for the existing provisioned identity. Verify sender/recipient and hosted delivery for the adopted journey. For eligible reset projects require uniform public responses, settings-only privilege, old-password denial, revoked sessions in both sibling projects, an unaffected foreign-organization session and fresh sign-in; independently read back each effect. For each selected journey, record the chosen boundary and verify stock and retained frontend parity, duplicate and concurrent redemption, expiry, scope, address replacement where applicable, and lost replies. Interrupt each durable boundary and independently verify the original receipt or a held outcome. A missing adopted case blocks handoff until it passes or a narrower pilot is explicitly approved.

<a id="task-hydra"></a>
## Prove Hydra grant lifecycle

- **Release ordering** · Qualify the recommended Option 1 on one pinned private Kratos/Hydra pair. If closure wins, require token-free `400 invalid_grant`. If release wins, allow at most one token-bearing response and deny subsequent managed use and refresh after closure. Lose the decision reply, require token-free `503` while the outcome is unknown, then restart and reconcile the same attempt without a second rotation or release. [Stage 0009 checklist](../phase/0009-hydra-grant-lifecycle/PLAN.md#acceptance-criteria) · [ADR 0015 experiments](../adrs/0015-cross-owner-token-release-order.md#qualification-experiments) · [Gap register](../../../../docs/reports/kratos/adr-gap-register.md#finding-hydra-release-order)
- **Hosted evidence** · Hosted stage 0009 is open. Kratos session and Hydra issuer owners, with Engine for direct revoke, review the shared decision record, primary closure, issuer settlement, actual token-bearing response count and successful neighbor refresh. Verify the route, response and durable receipt for each logout/revoke entry, including pending local cleanup and missing Hydra grant closure. [0009 acceptance](../phase/0009-hydra-grant-lifecycle/SPEC.md#observable-behavior)
- **Sources** · [Session track](feature-tracks.md#track-session) · [0009](../phase/0009-hydra-grant-lifecycle/SPEC.md)
- **Depends on** · [Browser/session](#task-browser), the [0006 private candidate](#task-private), Hydra grant mapping and its #133 prerequisite. **Owner** · Kratos session and Hydra issuer owners.
- **Deliverable** · Current-session check and exact grant cleanup at response release.
- **Acceptance** · Both release/revoke orderings, unavailable authority and unaffected grant pass on the deployed candidate. A stale or ambiguous result never releases a credential. Crash Control before B20 start and after B21 success. Page outstanding B07 intents, resume by the original close ID and verify exact grant settlement with a closed local fence.

<a id="task-operations"></a>
## Qualify observability and private capacity

Attribute the cost of the selected stock login and WhoAmI paths before proposing a candidate change. Use the paired diagnostic benchmarks to choose a change and the existing 0010–0012 gates to qualify it. [Attribution task](wasm-qualification.md#task-wasm-mvp-attribution) · [Capacity benchmarks](wasm-qualification.md#gate-wasm-mvp-capacity)

- **Next private MVP candidate** · Instrument stock WhoAmI with `highest_available` on both lanes. The Reader is deferred. A passing hosted 0010 preflight is required before the same candidate enters sustained capacity. [ADR 0006](../../../../docs/src/adrs/kratos/0006-optional-live-session-reader.md)

- **Sources** · [Operations track](feature-tracks.md#track-operations) · [0010](../phase/0010-capacity-readiness/SPEC.md) · [0011](../phase/0011-sustained-capacity/SPEC.md) · [0012](../phase/0012-origin-outage/SPEC.md)
- **Depends on** · [Prototype gate](#gate-prototype), [operator reads](#task-operator) and a pinned private deployment. **Owner** · Component and observability on-call.
- **Deliverable** · Version-pinned logs, traces, Issues, Logpush/R2, alert ownership, diagnostics, redaction and cleanup.
- **Acceptance** · Verify all deployed Workers and every alert's staged failure. Pass the 45-second preflight before the 30-minute two-project run. Match 0012 to the passing 0010 candidate before combining the results for W-009. Qualify the outage in a separate attributable experiment with an independently healthy neighbor. Preserve 55 MiB, 750 ms startup, 3.5 s warm p95 and unchanged Argon2 gates.

<a id="task-reader"></a>
## Evaluate the optional session reader

- **Sources** · [Reader track](feature-tracks.md#track-reader) · [Reader spec](../../../../docs/src/kratos/workers/live-session-reader.md)
- **Approval and evidence** · If the Reader is selected, release, Browser & Session and Reader owners record the exact B29 deployment owner, key custodian, grants, rotation overlap and rollback, then verify them before preflight. [0010 acceptance](../phase/0010-capacity-readiness/SPEC.md#observable-behavior)
- **Depends on** · [Browser/session](#task-browser) and exact primary schema/policy. **Owner** · Reader and Engine.
- **Deliverable** · Execute-only primary routine and optional digest boundary, isolated from default WhoAmI.
- **Acceptance** · Compare every supported result with stock policy and exercise expiry, foreign scope, AAL mismatch and outage. Only explicit unsupported proof falls back. If used for capacity, qualify the exact enabled profile before [operations](#task-operations).

<a id="gate-mvp"></a>
## Private MVP handoff

- **Sources** · [MVP milestone](../milestone/02-mvp.md) · [0015](../phase/0015-mvp-handoff/SPEC.md)
- **Depends on** · [Prototype](#gate-prototype), [Hydra](#task-hydra), [Control reconciliation and outage](tasks/mvp.md#task-mvp-control), [operations](#task-operations), [MVP operating controls](tasks/mvp.md#task-mvp-operations), [email gate](#gate-email) for the adopted invitation and other selected journeys, and the [hosted browser matrix](#task-hosted). Final frontend acceptance joins the applicable 0007, 0009 and 0014 receipts. The selected Reader profile also requires its [hosted qualification](tasks/mvp.md#task-mvp-live-session-reader). **Blocks** · Private pilot acceptance and final production handoff.
- **Pass** · Exact candidate, two-lane browser, operator, race, load, outage and the adopted invitation plus any other selected account journeys have reviewed evidence. Existing memory/capacity failures require a passing candidate preflight.
- **Cleanup evidence** · Join the [MVP retirement records](tasks/mvp.md#task-mvp-retirement) by window and candidate. Unknown physical cleanup or provider/grant disposition keeps the applicable handoff open.

<a id="task-recovery"></a>
## Rehearse production recovery

- **Sources** · [Recovery track](feature-tracks.md#track-recovery) · [0016](../phase/0016-recovery-failover/SPEC.md) · [Control custody](../../../../docs/src/kratos/workers/control.md#recovery-journal-and-acknowledgment-matrix)
- **Depends on** · Qualified W-009 candidate from [operations](#task-operations), [journal](#task-journal) for the journaled profile, and authorization for the isolated provider loss model. Stage 0016 may run while the MVP dossier is under review. [Program scheduling rule](../ROADMAP.md#order-of-hosted-work). **Owner** · Recovery operator, independent custodian and Engine.
- **Deliverable** · Supported loss model, provider-tier and backup/WAL provenance, isolated writer fence, reviewer, sealed journal, approved oldest restore and authorized isolated restoration drill.
- **First rehearsal** · The approved loss is one PostgreSQL primary with a surviving private journal and trusted shared account administration. Verify separate journal release permissions, restore the oldest supported eligible backup through the seal, and verify independent keys, tombstones and receipts. Missing proof holds the affected scope. Recovery qualification remains open. [ADR 0013](../../../../docs/src/adrs/kratos/0013-journal-deployment-isolation.md)
- **Coverage** · For the first rehearsal, the recovery owner and independent custodian independently reconcile all five classes. Every class must show zero lost acknowledged changes before the reviewer authorizes reopen. Carry those results into 0018. [0016 acceptance matrix](../phase/0016-recovery-failover/SPEC.md#acknowledgment-coverage)
- **Acceptance** · Verify the selected provider tier actually supports the declared loss model and backup/WAL lineage. Restore pre-change backup, replay all covered acknowledged writes, prove new password works and old password fails, preserve revocation/disable and unaffected neighbor. Missing evidence or key holds scope. Measure acknowledged loss and score the first rehearsal against the approved 60-minute detection-to-verified-reopen limit. [Timing criteria](../phase/0016-recovery-failover/SPEC.md#rehearsal-timing)

<a id="task-cutover"></a>
## Rehearse one-writer cutover and reversal

- **Development credential policy** · Test a generated account on each password path. Reverse an acknowledged destination password change and verify fresh sign-in with the changed password, denial of its predecessor and denial of old sessions. [0017 credential qualification](../phase/0017-cohort-cutover/SPEC.md#credential-qualification)
- **Sources** · [Recovery track](feature-tracks.md#track-recovery) · [0017](../phase/0017-cohort-cutover/SPEC.md)
- **Depends on** · [Recovery](#task-recovery). **Owner** · Control and Engine authority owners.
- **Deliverable** · Scoped cohort import, freeze, final delta, session epoch rotation and reversal.
- **Acceptance** · Quarantine collisions; reconcile verified addresses, accepted receipts and post-switch mutations. An independent observer verifies one writer at every transfer and reversal transition and confirms old sessions deny in both directions. Retain the fence when reversal coverage is incomplete.

<a id="gate-composition"></a>
## Qualify the production binding set

- **Sources** · [Edge route and response qualification](../../../../docs/src/kratos/workers/edge.md#public-route-and-response-qualification) · [Stateful release inventory](../../../../docs/src/kratos/stateful-release.md#release-inventory-and-hold) · [Operational signals](../../../../docs/src/kratos/observability.md)
- **Depends on** · Candidate-specific [operations evidence](#task-operations), the [journaled profile](#task-journal) and the exact production binding and state inventory. The optional [Reader gate](#task-reader) applies if selected.
- **Pass** · In an isolated environment prove same-scope Flagship selection, compatible asset/Worker rollback, one consumer/sender, active Workflow ownership and B07/B13 recovery at the proposed versions. Exercise every enabled Worker’s alerts and verify private R2 delivery. An incompatible previous version or unaccounted effect holds the affected lane.
- **Blocks** · Production composition sign-off. Live public traffic and authority movement retain their own decisions.
- **Privileged-action audit** · Require an approved authoritative record inventory and independently verify action coverage, write isolation, integrity and audit recovery. Attach each result separately from diagnostic archive delivery and alert receipt. [0018 acceptance](../phase/0018-production-handoff/SPEC.md#observable-behavior) · [Audit qualification](../../../../docs/src/kratos/observability.md#privileged-action-audit-qualification)

<a id="gate-production"></a>
## Production dossier and release gate

- **Sources** · [Production milestone](../milestone/03-production.md) · [0018](../phase/0018-production-handoff/SPEC.md)
- **Depends on** · [MVP handoff](#gate-mvp), [recovery](#task-recovery), [cutover](#task-cutover), [production composition](#gate-composition), [production operating controls](tasks/production.md#task-production-operations) and [verifier qualification](tasks/production.md#task-production-password-verifier). If retained, the [Reader](tasks/production.md#task-production-live-session-reader) must be requalified. Public Edge preparation is part of composition. Live public activation requires its separate decision. **Blocks** · Kratos production handoff under #232.
- **Release consumers** · Record the release-matrix and recovery inputs and their acknowledgment path. The application release matrix #185 consumes ownership evidence from #214. Integrated recovery #188 consumes #229. Rollout #189 consumes this dossier under #232. [Application dependency register](../../mapi/docs/workstream-dependencies.md#native-blockers)
- **Pass** · Exact release and serving versions, retention/custody approvals, state transfer, alert exercises, rollback and cleanup evidence are reviewed. Record the journal topology, named custodian and supported restore age. Verify rollback can read the retained journal with the required namespace, key and decoder versions. An independent reviewer reproduces the candidate profile and traces each gate to its exact evidence; the named owner signs the component handoff and records patch/security ownership. Distinguish this component verdict from application decisions #185, #188 and #189. Live movement and reopening are separately decided.
- **Cleanup evidence** · Join [Production retirement records](tasks/production.md#task-production-retirement) for the restore, reversal and composition windows. Review retained compatibility, evidence and custody dependencies and any holds before signing the dossier.

## Transitional retirement

Retain the stock fixture, current private ingress and verifier until replacement bindings, parity and rollback pass. Keep the old Queue consumer until sends settle or are parked. Keep old DO namespaces, readers, schema and keys through all active flows and supported restore windows. Stop new Workflow starts and reconcile in-flight operations before retiring a Control owner. Use the retirement task for each window, including failures and interrupted attempts. [Window manifest and closeout](transitional-work.md#window-manifest-and-closeout) · [Cleanup review and resource inventory](../../../../docs/reports/kratos/cleanup-awareness-review.md)

## Journal profile transition

Hold the candidate lane, verify Engine-to-journal B25/B26, restoring-Engine-only B27 and the private journal deployment’s exclusive B28 binding, and exclude old writers, reconcile committed pilot receipts and pending outboxes, then create and independently verify the baseline checkpoint and sealed high-water mark. Record key custody and the earliest supported restore point. Require the journal acceptance tests before switching covered acknowledgments to the stronger profile. Keep the prior pilot contract and rollback dependencies until the transition is complete. [Bootstrap retirement](transitional-work.md)

<!-- OBS-v1 -->
## Worker observability acceptance

For each applicable task, add the matching role check after working behavior and before refinement. Include independent evidence of success, fault, recovery, signal safety and cleanup. A failed observation holds the affected path. See [Kratos OBS-v1](../observability.md#task-observe).
