---
status: proposed
---

# Talos ADR 0016 · Selection of compatible release compositions

**Decision question** · Should MaPi ingress select a prequalified Worker composition per operation, and which fallback can it use when selection fails?

**Scope and owner** · MaPi ingress and all four Workers, including work that outlives a release selection. MaPi release owner owns movement and rollout disposition. State owners attest compatibility. [ADR 0002](0002-private-worker-responsibilities.md) · [ADR 0009](0009-independent-recovery-and-one-writer-handoff.md)

**Decision order** · Preserve whole-composition pinning in the candidate contract. Rehearse the rollout and fallback at W-008-A after W-007 recovery qualification, before the W-008-B Talos disposition and separate MaPi rollout decision. [Roadmap decision order](../ROADMAP.md#adr-decision-order)

## Proposal and rationale

Recommend one fixed, prequalified Worker composition for the first cohort, selected and pinned at authorized MaPi ingress for each operation. Enable Flagship cohort selection only after a second whole composition and its fallback pass rehearsal. A fixed composition keeps the compatibility matrix small. Whole-composition selection later enables cohort rollout while keeping supported combinations explicit. Carry the selected identity through retries and keep admitted intents, Queue readers and Workflow runs on compatible participants. On selection failure use an approved baseline only if it can serve that operation under current ownership and hold state. Otherwise return unavailable. Writer movement and reopen stay under the hold and handoff protocol. [Environments and release record](../../../../docs/src/talos/stateful-release.md#environments-and-release-record) · [Mixed-version deployment](../../../../docs/src/talos/service-contracts.md#mixed-version-deployment)

## Alternatives and consequences

- A fixed composition per environment reduces compatibility combinations and flag dependencies. Cohort rollout and fallback require another controlled deployment or routing change.
- Independent per-Worker selection gives teams more flexibility and multiplies compatibility states. Each allowed combination needs evidence that readers can interpret work started before the selection changed.

## Before approval

- **W-008-A rehearsal** · State owners attest the actual script versions, namespace identities and supported RPC, event, stored-state and recovery readers. Exercise an unavailable selector, incompatible reader, same-operation retry across a selection change, delayed messages and sleeping Workflows. Verify selection respects a hold and reversal preserves a post-cutover revoke. Qualify the exact fallback before offering it to a cohort. [Handoff task](../delivery/implementation-tasks.md#task-release) · [W-008 · #201](https://github.com/aRustyDev/MaPi/issues/201)
- **W-008-B and MaPi rollout** · The Talos handoff records the supported cohort, exact composition, eligible fallback if any, state ownership and named rollback owner. MaPi release owner accepts the rollout and fallback scope through the separate combined-release decision. [MaPi release matrix · #185](https://github.com/aRustyDev/MaPi/issues/185) · [MaPi rollout · #189](https://github.com/aRustyDev/MaPi/issues/189)

## Local implementation evidence

Local checks passed for verifying deployment pins, for retained receipts and key references, and for restoring a modeled journal through the latest head. A follow-up fixture tests whole-composition pinning, concurrent retry, selector failure, compatible fallback and held-scope refusal against modeled routes. Actual composition qualification, retained reader interoperability and fenced reversal await W-008. [Selection fixture results](../../../../docs/reports/talos/adr-contract-experiments.md#adr-0016-local-evidence) [Local rerun and W-008 gate map](../../../../docs/reports/talos/adr-0016-evidence/index.md)
