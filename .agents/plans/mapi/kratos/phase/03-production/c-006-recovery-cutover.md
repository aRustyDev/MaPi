# C-006 Credential continuity, recovery and authority transfer in Kratos Production

[Inventory row](../../CAPABILITIES.md#c-006) · [Milestone](../../milestone/03-production.md)

## Delivery

- Prove Kratos database failover preserves acknowledged security changes.
- Rehearse identity import and one-writer cutover for a Kratos cohort.
- Hand off the verified Kratos candidate to the MaPi release roadmap.

## Builds on

[Kratos MVP plan](../../phase/02-mvp/c-006-recovery-cutover.md) · [E-05](../../docs/assessment.md#e-05) · [E-08](../../docs/assessment.md#e-08) · [E-09](../../docs/assessment.md#e-09). Exact candidate, fail-closed control and replay proof.

## Implementation steps

1. Select a verified PostgreSQL failover class and a recovery fence for live identity decisions. Simulate loss of the primary after acknowledged password and session changes and verify independent receipts against the recovered database.
2. Run a scoped import and remap supported identifiers from the legacy authority. Stage a credential strategy, freeze writes, verify the final delta, require fresh session generation and rehearse reversal after a target write.
3. Publish the Kratos-only release dossier with toolchain and source provenance, strategy and route allowlist, known differences, support owners, escalation procedure, licensing/patch cadence, and test results. Include courier evidence if its journeys are adopted.

## Acceptance evidence

- [W-010](../../docs/github-issues.md#w-010). Restore a verified backup with its durable WAL tail or promote its eligible replica. The old credential, disabled identity and revoked sessions stay unusable. Meet zero acknowledged security changes lost and the proposed 60-minute RTO for the declared fault class, or keep the cohort fenced.
  - **Restore a post-backup password change and revoke**. The new password works, the old one and revoked or disabled state remain denied. Resume only within the verified fault model and after the recovery fence is cleared.
- [W-011](../../docs/github-issues.md#w-011). Export/import manifests reconcile the same identities and verified address state. Duplicate owners are quarantined, new writes are reconciled before authority changes, and the pre-cutover session cannot reappear.
  - **Rehearse one cohort and reverse one committed identity change**. One authority serves writes. Conflicts stay quarantined, old sessions do not regain activity, and reversal preserves the acknowledged identity change or remains fenced.
- [W-012](../../docs/github-issues.md#w-012). A reviewer can reproduce the exact profile and map open criteria to existing work. The candidate and its authorized cohort are explicit, and release blockers remain visible. Mark component readiness independently of application-level release approval.

[Compatibility cases](../../docs/source-spec.md#compatibility-and-acceptance-cases)

## Issues and blockers

- [W-010](../../docs/github-issues.md#w-010) · after [W-009](../../docs/github-issues.md#w-009) · Existing related work [#138](https://github.com/aRustyDev/mapi/issues/138), [#142](https://github.com/aRustyDev/mapi/issues/142), [#188](https://github.com/aRustyDev/mapi/issues/188).
- [W-011](../../docs/github-issues.md#w-011) · after [W-010](../../docs/github-issues.md#w-010) · Existing related work [#129](https://github.com/aRustyDev/mapi/issues/129), [#142](https://github.com/aRustyDev/mapi/issues/142), [#143](https://github.com/aRustyDev/mapi/issues/143), [#147](https://github.com/aRustyDev/mapi/issues/147), [#188](https://github.com/aRustyDev/mapi/issues/188).
- [W-012](../../docs/github-issues.md#w-012) · after [W-011](../../docs/github-issues.md#w-011) · Existing related work [#129](https://github.com/aRustyDev/mapi/issues/129), [#147](https://github.com/aRustyDev/mapi/issues/147), [#185](https://github.com/aRustyDev/mapi/issues/185), [#188](https://github.com/aRustyDev/mapi/issues/188).

Open question. Eligible WAL, cohort invalidation and RTO.

## Other milestones for this item

[Kratos MVP](../../phase/02-mvp/c-006-recovery-cutover.md)
