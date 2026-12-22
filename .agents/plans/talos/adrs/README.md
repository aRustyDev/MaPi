# Talos plan architecture decisions

Plan decisions are recorded here. Approved project decisions are linked to the [Talos project records](../../../../docs/src/adrs/talos/).

Each record identifies its decision scope. W-series stages own qualification and release status. [Stage dispatch index](../phase/INDEX.md) · [ADR review and open decisions](../../../../docs/reports/talos/adr-review.md)

## Project-approved private staging decisions

| Decision | Execution stages | Scope |
| --- | --- | --- |
| [ADR 0001 · Pinned OSS runtime and project-owned SQLite](../../../../docs/src/adrs/talos/0001-private-runtime-and-project-storage.md) | [W-001](../phase/0001-provenance-and-wire-contract/PLAN.md) | Owner-approved for private synthetic staging |
| [ADR 0008 · Qualification tied to the serving deployment](../../../../docs/src/adrs/talos/0008-exact-candidate-qualification.md) | [W-005](../phase/0005-hosted-admission/PLAN.md), [W-006](../phase/0006-capacity-and-redaction/PLAN.md) | Owner-approved private staging workload. Exact deployment evidence is a plan requirement. |
| [ADR 0018 · Registry lifetime and durable authorization](../../../../docs/src/adrs/talos/0018-registry-continuity.md) | W-005-D and W-006 | Accepted 2026-12-22. [Independent evidence still required](0018-registry-continuity.md). |

## Plan decisions

| Decision | Execution stages | Scope |
| --- | --- | --- |
| [ADR 0002 · Private Worker responsibilities by phase](0002-private-worker-responsibilities.md) | [W-001](../phase/0001-provenance-and-wire-contract/PLAN.md), [W-005](../phase/0005-hosted-admission/PLAN.md), [W-007](../phase/0007-replacement-primary-recovery/PLAN.md), [W-008](../phase/0008-handoff-and-release/PLAN.md) | Selected delivery design for Talos |
| [ADR 0003 · Scoped Admin grants and replay-safe key lifecycle](0003-authorized-lifecycle-and-replay.md) | [W-002](../phase/0002-lifecycle-replay/PLAN.md), [W-005](../phase/0005-hosted-admission/PLAN.md) | Selected for the private issued-key profile |
| [ADR 0004 · Project-scoped inventory and signed pagination](0004-authoritative-inventory-and-cursors.md) | [W-003](../phase/0003-scoped-inventory/PLAN.md) | Selected for the private inventory contract |
| [ADR 0005 · Synchronous expiry and fenced maintenance](0005-synchronous-expiry-and-maintenance.md) | [W-004](../phase/0004-expiry-and-maintenance/PLAN.md) | Selected for Prototype and later verification |
| [ADR 0006 · Machine admission at the protected resource owner](0006-machine-admission-and-final-fence.md) | [W-005](../phase/0005-hosted-admission/PLAN.md), [W-006](../phase/0006-capacity-and-redaction/PLAN.md) | Selected for the first private machine route |
| [ADR 0007 · Transactional lifecycle audit and asynchronous export](0007-transactional-audit-and-export.md) | [W-002](../phase/0002-lifecycle-replay/PLAN.md), [W-006](../phase/0006-capacity-and-redaction/PLAN.md), [W-008](../phase/0008-handoff-and-release/PLAN.md) | Selected audit boundary for the delivery plan |
| [ADR 0009 · Independent recovery of acknowledged state and one-writer handoff](0009-independent-recovery-and-one-writer-handoff.md) | [W-007](../phase/0007-replacement-primary-recovery/PLAN.md), [W-008](../phase/0008-handoff-and-release/PLAN.md) | Required by the production plan, pending qualification |

## Open decision drafts

The [Talos ADR gap register](../../../../docs/reports/talos/adr-gap-register/index.md) records the evidence, gate and decision owner for each finding.

The [ADR extraction inventory](../../../../docs/reports/talos/adr-extraction.md) traces the proposed decisions to the stage specs and lists open amendments.

| Draft | Affected stages |
| --- | --- |
| [ADR 0010 · Keto policy revision at machine dispatch](0010-policy-revision-at-machine-dispatch.md) | W-005/W-006, carried into W-008 |
| [ADR 0011 · Unsealed reservation after primary loss](0011-unsealed-reservation-after-primary-loss.md) | W-007 and W-008 |
| [ADR 0012 · Audit export backlog and Authority capacity](0012-audit-export-backlog-and-authority-capacity.md) | Production Jobs qualification and W-008 |
| [ADR 0013 · Runtime and storage for the first Production cohort](0013-production-runtime-and-storage-adoption.md) | W-006 through W-008 |
| [ADR 0014 · Authentication and versioning for private RPC](0014-private-rpc-authentication-and-versioning.md) | W-002, W-005 and W-008 |
| [ADR 0015 · Project key custody and epoch changes](0015-project-key-custody-and-epochs.md) | MVP recovery drill, W-007 and W-008 |
| [ADR 0016 · Selection of compatible release compositions](0016-compatible-release-selection.md) | MVP rehearsal and W-008 |
| [ADR 0017 · Independent telemetry and diagnostic archive](0017-independent-telemetry-and-diagnostic-archive.md) | W-006 and W-008 |

<!-- OBS-v1 -->
## Worker observability acceptance

OBS-v1 is the portfolio development requirement. Retain stronger service-specific restrictions. Any prohibited signal needs a reviewed alternative with an owner, test receipt and review trigger. Existing proposed sink and release decisions keep their status. See [Talos OBS-v1](../observability.md#dec-obs-v1).
