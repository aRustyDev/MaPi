---
status: proposed
---

# Talos ADR 0015 · Project key custody and epoch changes

**Decision question** · Who may assign a project, provision its key versions, and authorize activation and retirement across a replacement or release?

**Scope and owner** · MaPi project operator, Security key custodian, Recovery and Authority own their parts of F11. Confirm the named owner of production custody policy. This covers signing and cursor epochs, recovery artifact custody and the references needed after primary loss. [F11 ownership](../../../../docs/src/talos/recovery-protocol.md#f11-project-bootstrap-and-epoch-ownership) · [ADR 0009](0009-independent-recovery-and-one-writer-handoff.md)

**Decision order** · Prepare isolated fixtures in MVP. After accepted W-006-D, settle the custody model and fault charter in W-007-A before staging Production keys or running the replacement drill. [Roadmap decision order](../ROADMAP.md#adr-decision-order)

## Proposal and rationale

Recommend allowlisted secret bindings per environment, project, purpose and key version for the first cohort. Require a signed Registry assignment and a separate Security-attested manifest. Begin held. Recovery authorizes the named epoch change and Authority commits the reference and disposition through the independent seal. Stage current and retained references on both eligible releases. Separate logical retirement from physical destruction. This keeps key authority auditable and limits the impact of a custody error. Binding count and retained versions can limit the cohort. [F11 flow](../../../../docs/diagrams/talos-cloudflare/flow-analysis/flows/project-and-key-epochs.md) · [Authority target](../../../../docs/src/talos/workers/authority.md#recovery-and-epoch-target)

## Alternatives and consequences

- Pin purpose-specific bindings for each enabled project. This makes cross-project reference selection auditable. Binding count and retained versions may limit the cohort.
- Qualify a scoped online key resolver if binding growth exceeds the supported cohort. Its workload identity, availability, fencing and independent custody become part of admission and restore evidence.
- Share a signing key as in disposable fixture work. This reduces configuration and widens the impact of a custody or retirement error across projects.

## Before approval

- **W-007-A custody and recovery charter** · Name the custody-policy approver. MaPi Registry, Security, Recovery and Authority agree who can assign, provision, activate and retire each version. Measure binding headroom with current and retained versions. Recovery, Security and the release owner agree the fault scope, recovery objectives and supported restore horizon before the drill. Evaluate a scoped online resolver only if binding growth rules out the intended cohort, and include its availability and custody in qualification if selected. [Genesis task](../delivery/recovery-tasks.md#task-recovery-production-genesis) · [Recovery policy task](../delivery/recovery-tasks.md#task-recovery-production-policy)
- **W-007-B replacement drill** · Recovery and the independent reviewer verify held genesis, first sealed activation, rejection of wrong assignment or purpose, same-operation replay after a lost reply, and restore using retained versions. Test the oldest supported checkpoint with a continuous tail and retained keys. Missing keys or evidence keep the project held. [Epoch task](../delivery/recovery-tasks.md#task-recovery-production-epoch) · [W-007 · #200](https://github.com/aRustyDev/MaPi/issues/200)
- **W-008 release and retirement** · State owners verify both eligible releases can read required old versions. Before retirement, Security and Recovery verify the approved horizon and dependencies from live credentials, cursors, pending work and rollback. Record approval before destruction. The proposed 30-day maximum restore age and 45-day minimum evidence retention await approval under the recovery charter. [Acknowledgment retention](../../../../docs/src/talos/recovery-protocol.md#acknowledgments-and-retention) · [W-008 · #201](https://github.com/aRustyDev/MaPi/issues/201)

## Local implementation evidence

The local fixture exercised separate signed roles, held genesis, retained readers, scope checks and logical retirement before destruction. W-007-A still owns custody authority and the recovery charter. W-007-B measures binding and key availability and proves the approved restore horizon on the replacement. [Results and W-007 handoff](../../../../docs/reports/talos/adr-contract-experiments.md#adr-0015-local-evidence) · [Local rerun and qualification by gate](../../../../docs/reports/talos/adr-0015-evidence/index.md#gate-0015-charter)
