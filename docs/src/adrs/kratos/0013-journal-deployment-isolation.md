---
status: accepted
scope: first stage 0016 primary-loss rehearsal
qualification: open
date: 2026-12-08
---

# Kratos ADR 0013 · Recovery journal deployment and administrative isolation

**Qualification owners** · Control, Engine, release and independent recovery custody. The development rehearsal uses a generated service identity for R10. Production custodian assignment is deferred. The sign-off owner remains open.

## Decision outcome

On December 8, 2026, the project decision-maker approved option A for the **first isolated stage 0016 rehearsal**. Model the loss of one supported PostgreSQL primary. The private journal survives in a separate restore domain and its deployment has release permissions independent of ordinary Control and Workflow releases. The shared account administrator is trusted in this rehearsal. Loss or misuse of that administrator, and simultaneous loss of the primary and journal, require a separately approved model and evidence.

Independent custody must supply usable key versions and signed checkpoints outside the restored primary's domain. If the required receipt range, checkpoint, tombstone or key is missing, keep the affected scope held. Recovery qualification remains open. The first rehearsal measures the supported restore age against the approved zero-loss and 60-minute criteria and tests the hold outside evidence coverage. The rehearsal manifest records the generated custodian's identifier. The production release dossier will need a separate custody assignment. Production retention, recovery qualification and activation remain open. [Stage 0016 restore window](../../../../.agents/plans/kratos/phase/0016-recovery-failover/SPEC.md#measured-restore-window)

## Context and scope

ADR 0008 places encrypted replay evidence outside the primary SQL restore domain and reserves B27 for the restoring Engine. The earlier Control SPEC and diagram show the co-located journal handler and Workflow deployment. A denied B27 call verifies endpoint authorization. Deployment qualification must also establish which code and administrators can reach the namespace, change bindings, alter holds, or retire checkpoints and key versions. [Control caller contract](../../kratos/workers/control.md#service-binding-api-and-callers) · [Earlier journal restore diagram](../../../diagrams/kratos-cloudflare/flow-analysis/deployment.html#journal-recovery) · [Journal ADR 0008](../../../../.agents/plans/kratos/adrs/0008-independent-journal-and-replay-authority.md)

## Selected direction

Qualify the production design on a dedicated private journal deployment, with release grants separate from Control’s Workflows. The journal deployment alone binds the separately retained B28 JournalState namespace and exposes the narrow B25 append, B26 admission and B27 sealed replay entrypoints. Control retains recovery orchestration through authorized commands. Only the restoring Engine reads B27 pages and decrypts replay material. Workflows send scoped B12 commands and receive receipts. Independent custody retains the required key versions and signed checkpoints outside the restored owner domain. [Binding matrix](../../../../.agents/plans/kratos/delivery/roadmap/binding-matrix.md#journal) · [Ambiguous mutation and journal protocol](../../kratos/stateful-release.md#ambiguous-mutation-and-journal-protocol)

Use co-location for the isolated protocol fixture. Run production qualification on the separate deployment. A later claim covering loss or misuse of shared account administration would require independent journal administration and a separate qualification. [Protocol foundation](../../../../.agents/plans/kratos/delivery/implementation-tasks.md#task-journal-foundation) · [Journal qualification](../../../../.agents/plans/kratos/delivery/implementation-tasks.md#task-journal)

## Alternatives and consequences

| Option | Trade-off |
| --- | --- |
| Control deployment with a dedicated JournalState restore domain | Closest to the current design and avoids another service deployment. Control and Workflow code share release and administrative trust, so the accepted loss and privilege model must account for that common boundary. |
| Private journal deployment with independent release grants | Separates the journal binding and hold administration from Workflow releases. Adds service, configuration and rollback coordination. Verify that shared account administration still fits the declared fault model. |
| Separately administered journal and checkpoint custody | Addresses a broader common-administration failure model if independently proven. Requires a supported authenticated connection, custody and availability proofs, and a reproducible recovery path when a common dependency fails. |

## Open qualification gates

- Pin the rehearsal primary, journal deployment, namespace, separate release principals and shared account administration. Independently read back who can bind, rebind or delete JournalState, change holds, and recover signed checkpoints and usable keys. Verify that ordinary Control and Workflow release identities cannot deploy or modify the journal handler, reach or rebind B28, or change its holds outside the authorized command path. Verify B27 denies a Workflow, ordinary or stale writer, foreign scope and wrong seal. Record the shared administrator's effective privileges as a trust assumption. [Binding gates B27–B28](../../../../.agents/plans/kratos/delivery/roadmap/binding-matrix.md#b27-gate) · [Journal qualification](../../../../.agents/plans/kratos/delivery/implementation-tasks.md#task-journal)
- Once separate authorization for the isolated run is recorded, lose the declared primary and restore the oldest supported eligible backup through the seal. Compare acknowledged state and timing. Verify the selected topology's failure and rollback cases, including missing namespace, checkpoint, receipt range or key. Keep the affected lane held when evidence cannot establish a safe reopen. Journal and primary co-loss requires a separately supported model and evidence. [0016 SPEC](../../../../.agents/plans/kratos/phase/0016-recovery-failover/SPEC.md) · [Recovery gate](../../../../.agents/plans/kratos/delivery/implementation-tasks.md#task-recovery) · [#229](https://github.com/aRustyDev/MaPi/issues/229)
- Record the exact topology, named custodian and supported restore age in the release dossier. Verify namespace continuity and compatible rollback with retained ciphertext, usable keys and decoders before enabling the stronger acknowledgment. [Held restore ADR 0009](../../../../.agents/plans/kratos/adrs/0009-held-restore-and-one-writer-cutover.md) · [State continuity ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md) · [#232](https://github.com/aRustyDev/MaPi/issues/232)
