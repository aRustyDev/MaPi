---
status: proposed
date: 2026-12-08
---

# ADR 0009 · Held restore, one-writer transfer and verified reopen

**Review owners** · Control, Engine, recovery and independent review owners

**Bindings** · B07, B11–B12, B19–B20, B22, B25–B28

## Context

Routing can be rolled back quickly. A password change, disablement or provider effect can survive a route switch and must remain accounted for on reversal. A backup may also predate the evidence needed to reconstruct acknowledged state. [Stateful release contract](../../../../docs/src/kratos/stateful-release.md#restore-and-verified-reopen)

## Decision outcome

Control holds the affected scope and fences the old writer. An authorized recovery Workflow uses B22 for the declared backup/WAL lineage and commands replay into a held, isolated primary. Independently compare restored owner state and receipts through the seal. Require a distinct reopen decision before publishing the generation. For cohort transfer or reversal, freeze, apply the final delta, quarantine collisions, rotate session epochs and verify one writer and old-session denial in both directions.

## Alternatives and trade-offs

A route-only rollback can point traffic at stale credentials. Reopening on successful database startup leaves grant, provider and journal outcomes unresolved. The held-lane design trades scoped downtime for independently verifiable recovery while a healthy neighbor remains available.

## Consequences and qualification

The first stage 0017 rehearsal transfers two allowlisted generated accounts owned exclusively by one project. One keeps a proven-compatible password and one must re-enroll. A conflicting mapping stays quarantined. Sibling and foreign accounts serve only as controls through transfer and reversal. Rehearsal qualification and production cutover remain open. [Approved cohort and password policy](../../../../docs/src/adrs/kratos/cohort-rehearsal-passwords.md)

The first rehearsal uses a planned reversal. The destination acknowledges the password change and an independent generated observer verifies fresh destination sign-in with the changed password. Only then may a separate generated approver authorize reversal. Keep the cohort held until the destination writer is fenced, its acknowledged changes are reconciled and the original writer has a distinct reopen approval. [Approved reversal trigger](../../../../docs/src/adrs/kratos/cohort-rehearsal-passwords.md#planned-reversal)

W-009, qualified journal evidence and an authorized isolated loss model admit 0016 while the 0015 dossier is under review. The 0016 rehearsal verifies its own independent reopen. Its receipt permits the 0017 transfer and reversal rehearsal once the manifest matches the approved cohort and mapping scope and the pinned candidates can enforce the approved reversal controls. Verify the final-delta watermark and preservation of acknowledged destination changes on reversal. Stage 0018 joins pilot, recovery and reversal evidence. Measure zero lost acknowledged critical security changes and at most 60 minutes from detection and fencing to verified reopen as proposed targets under the approved model. Bound restore age by backup/checkpoint and contiguous receipt, replay, tombstone and usable-key coverage. Keep the affected scope held if its backup predates that coverage. Retire only drained rehearsal resources and preserve live evidence through retry, restore and rollback. [Recovery gate](../delivery/implementation-tasks.md#task-recovery) · [Cutover gate](../delivery/implementation-tasks.md#task-cutover) · [Production roadmap](../delivery/roadmap/phases.md#mil-production-detail)
