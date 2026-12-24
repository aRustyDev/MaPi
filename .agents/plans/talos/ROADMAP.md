# Talos execution roadmap

| Milestone | Workstreams | Exit evidence |
| --- | --- | --- |
| PoC | [W-001](phase/0001-provenance-and-wire-contract/PLAN.md) | Reproducible pin, native oracle and Worker contract |
| Prototype | [W-002](phase/0002-lifecycle-replay/PLAN.md), [W-003](phase/0003-scoped-inventory/PLAN.md), [W-004](phase/0004-expiry-and-maintenance/PLAN.md) | Scoped durable lifecycle and Admin replay, inventory compatibility, expiry and delayed-work behavior |
| MVP | [W-005](phase/0005-hosted-admission/PLAN.md), [W-006](phase/0006-capacity-and-redaction/PLAN.md) | Exact hosted functional acceptance and qualified same-build runtime, load, audit and privacy evidence |
| Production | [W-007](phase/0007-replacement-primary-recovery/PLAN.md), [W-008](phase/0008-handoff-and-release/PLAN.md) | Primary-loss proof, fenced cutover/rollback, and exact Talos go or hold for the combined release |

The [delivery variants](delivery/index.md) map the target Worker specifications to staged capabilities, dependencies and evidence. The [phased implementation roadmap](delivery-roadmap/index.md) links the Worker-specific tasks, feature tracks and temporary work to these W-series gates. The proposed MVP has private Admin, Authority and staging-only Recovery. The Production target includes all four Workers and the live Recovery fence. Existing W-series plans retain milestone status and qualification ownership.

The [Cloudflare permissions map](../../../docs/reports/talos/cloudflare-permissions-map.md) maps PoC fixture access, W-005/W-006 deployment and observation, and W-007/W-008 custody, release and retirement to scoped roles and proposed credentials.

The [ADR extraction inventory](../../../docs/reports/talos/adr-extraction.md) traces each proposal to its design and evidence. The [decision order](#adr-decision-order) lists the recommended option and the evidence and approval due at each gate.

```mermaid
flowchart LR
  W1["W-001 Pin and parity"] --> W2["W-002 Lifecycle and Admin"]
  W1 --> W3["W-003 Inventory"]
  W2 --> W4["W-004 Expiry and maintenance"]
  W3 --> W4
  W2 --> W5["W-005 Integrated admission"]
  W3 --> W5
  W4 --> W5
  K["#205 Keto oracle evidence"] --> W5
  W5 --> W5D["W-005-D Exact candidate commitment"]
  W5D --> W6["W-006 Hosted full profile"]
  W6 --> W6D["W-006-D Accepted capacity disposition"]
  W6D --> W7["W-007 Primary loss"]
  W7 --> W8["W-008 Handoff"]
```

The [Talos Data Flow Map](data-flow-map/index.md) and [phased experiments](delivery-roadmap/index.md#exp-poc-runtime-baseline) link runtime and admission benchmarks, staging Recovery, primary replacement, export and handoff to the existing W-series gates.

## ADR resolution by milestone

| Gate | Decision or evidence due |
| --- | --- |
| W-001 and W-003/W-004 | Reconcile the pinned operation and negative-transport matrix, then inventory and expiry evidence. Freeze the shared RPC trust and versioning contract before the affected W-002/W-005 bindings. [Evidence closeout](delivery/adr-resolution.md#task-tadr-05) · [Decision timing](delivery/adr-resolution.md#which-adrs-should-wait-for-implementation-evidence) |
| W-005/W-006 | Decide Keto policy-revoke ordering for the claimed route before candidate freeze. Authenticate W-005-D for that deployment before hosted load and live observation. W-006-D records the measured scope. Qualify the independent Worker and producer probes and archive paging and clearing on the selected deployment. [Telemetry fixtures](../../../docs/reports/talos/adr-contract-experiments.md#adr-0017-local-evidence) · [Admission](delivery/adr-resolution.md#task-tadr-04) · [Exact candidate](delivery/adr-resolution.md#task-tadr-02) |
| W-007 | After accepted W-006-D, agree the fault and custody charter and the unsealed-reservation disposition in W-007-A. W-007-B proves recovery for each promised sealed acknowledgment class on the exact deployment. The local fixtures inform the charter and leave disposition, custody and restore limits open. [Recovery](delivery/adr-resolution.md#task-tadr-03) · [Local evidence](delivery/adr-resolution.md#evidence-available-for-the-next-gates) |
| W-008 | Measure the export reserve, supported outage and drain before enrolling export scopes. Approve sampling, archive access and retention on the measured Production graph. Verify writer freeze coverage for any Control transfer and select a supported cohort and compatible fallback. Hand component evidence to the MaPi release decision. [Backlog fixtures](../../../docs/reports/talos/adr-contract-experiments.md#adr-0012-local-evidence) · [Export policy](delivery/adr-resolution.md#task-tadr-06) · [Transfer proof](delivery/adr-resolution.md#task-control-transfer) · [Approval record](delivery/adr-resolution.md#task-tadr-07) |

The [ADR resolution plan](delivery/adr-resolution.md) records the decision owners, prerequisites and acceptance evidence for each finding.

The local [Talos ADR experiments](../../../docs/reports/talos/adr-contract-experiments.md) provide local evidence for dispatch, private RPC, replacement, key custody, export backlog, independent monitoring, cohort limits and release selection. Use the [W-series handoff](delivery/adr-resolution.md#evidence-available-for-the-next-gates) for open decisions, exact binding qualification and pinned Prototype evidence reuse.

<a id="adr-decision-order"></a>
## Decision order for ADRs 0013–0017

Use the Worker-native runtime in ADR 0013 as the working target. Settle private RPC trust and prepare telemetry in parallel, then settle custody and rehearse compatible release selection. Decide formal Production adoption last. All five ADRs are proposed, and the gate owners record what they approve for the named candidate and scope. Use the [W-005 through W-008 readiness checklist](delivery/adr-readiness-checklist.md) to dispatch local preparation and track hosted evidence and approvals.

| Decision order | Recommended option | Evidence and approval due |
| --- | --- | --- |
| **1a · W-002/W-005** [ADR 0014 · Private RPC](adrs/0014-private-rpc-authentication-and-versioning.md) | Named private bindings plus signed, versioned grants and receipts. Pin separate MVP and Production receipt profiles. | Name the shared trust-policy approver before interface freeze. Verify producer/receiver vectors, then actual private bindings, zero writes on denials and same-nonce replay. State owners attest retained readers and trust rotation at W-008. [Wire task](delivery/implementation-tasks.md#task-wire-contract) |
| **1b · W-006** [ADR 0017 · Telemetry](adrs/0017-independent-telemetry-and-diagnostic-archive.md) | Redacted terminal outcomes, independent probes and an allowlisted private R2 archive. | Prepare offline in parallel. Authenticate W-005-D for the exact candidate and approve the window before hosted load and live observation. Verify alert fire and clear, archive fail and recovery, redaction and trace-independent audit. At W-008, the named Production policy approver records sampling, access and retention after Security and cost review. [Commitment gate](delivery/implementation-tasks.md#gate-commitment) · [Observability task](delivery/implementation-tasks.md#task-observability) |
| **2 · W-007** [ADR 0015 · Key custody](adrs/0015-project-key-custody-and-epochs.md) | Purpose-specific bindings, separately attested Registry assignment and Security manifest, and sealed epoch changes from held genesis. | After accepted W-006-D, the named custody approver agrees the W-007-A custody charter and binding scope. Recovery, Security and the release owner agree the restore horizon before the drill. W-007-B verifies the oldest supported restore, retained keys and missing-key hold. [Recovery policy task](delivery/recovery-tasks.md#task-recovery-production-policy) · [Recovery gate](delivery/implementation-tasks.md#gate-recovery) |
| **3 · W-008-A** [ADR 0016 · Release selection](adrs/0016-compatible-release-selection.md) | Pin one fixed composition for the first cohort. Expand Flagship selection only to a separately qualified whole composition and eligible fallback. | Use the local pin and fallback cases to prepare the exact candidate rehearsal. State owners attest compatibility and prove retry, delayed work, selector failure, hold and reversal. Record rollout and fallback scope for the MaPi release owner. [Selection fixture](../../../docs/reports/talos/adr-contract-experiments.md#adr-0016-local-evidence) · [Handoff task](delivery/implementation-tasks.md#task-release) |
| **4 · W-008-B** [ADR 0013 · Runtime adoption](adrs/0013-production-runtime-and-storage-adoption.md) | Adopt pinned OSS Go/Wasm and one SQLite Durable Object per project for a measured cohort. Qualify a measured reduction or hold if bounds are missed. | The named adoption approver reviews W-006 capacity, W-007 zero lost acknowledgments and verified reopen within 60 minutes for the approved fault, and W-008 live Recovery measurements and one-writer reversal. Record exact artifact, cohort and rollback owner. The Talos disposition feeds the separate MaPi rollout decision. [Local cohort fixture](../../../docs/reports/talos/adr-contract-experiments.md#adr-0013-local-evidence) · [MVP gate](delivery/implementation-tasks.md#gate-mvp) · [Release gate](delivery/implementation-tasks.md#gate-production) |

## Wasm runtime selection

The first-tranche Rust issued-key verifier uses the same isolated project state and final generation read as the pinned Go reference. The lifecycle writer and receipt settlement remain on the existing Authority in the local experiment. The narrow read path is a candidate. Continue with Rust lifecycle parity and exact-composition qualification before an adoption disposition. [Local handoff and reproduction](../../../docs/src/reports/talos-rust-verifier.md)

## Current dispatch

The December 8 preflight verified the latest recorded held successor's OWNER comment `7452152431`, protected qualification bytes and archived independent pin. The earlier timing commitment `7427344216` covers distinct allocations. W-006-A and offline W-006-C passed 82 local tests. [Commitment and local preflight](../../../docs/reports/talos/w-006-local-preflight.md)

**Hosted W-006-B and live W-006-C · HOLD.** December 8 read-only inventory matched the Talos-direct successor. The pre-load tracing-disabled audit is approved for OWNER `7452152431`. Dispatch requires a current bounded slot and an independent observer release. Hosted load and live telemetry remain held for same-pin audit and verified fixture retirement, then require separate approval. [Hosted readiness and approval packet](../../../docs/reports/talos/w-006-hosted-readiness.md) · [Stage dispatch](phase/INDEX.md)

The published compact run missed capacity, latency and memory targets. #199 remains open and no hosted capacity or cohort disposition resulted from the local preflight. W-007 remains behind accepted W-006-D. [Published capacity results](https://github.com/aRustyDev/MaPi/issues/199#issuecomment-7419748551)

## Component planning

The [component roadmap](component/ROADMAP.md) records the conversion view, work IDs and issue ownership.

<!-- OBS-v1 -->
## Worker observability acceptance

Require the Observed checkpoint for each working slice before refinement and at each stage exit. Schedule isolated hosted observation at first deployment and by Prototype exit for serving Workers. Keep pilot and release gates separate. See [Talos OBS-v1](observability.md#task-observe).
