# Keto Production · Verify recovery and Keto handoff

[Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/17)

## Objective

Prove the Keto-specific recovery and authority switch in isolated staging. Produce the Keto evidence for the later MaPi application roadmap.

## Current evidence

The local stale-route and replay fixtures inform the rehearsal. PostgreSQL primary replacement, grant authority rollback and the Keto release handoff remain open on the qualified candidate. [Evidence ledger](../docs/assessment.md#implementation-evidence-and-remaining-work)

## Exit gate

After a snapshot, acknowledge a revoke and grant, lose the isolated primary, restore using independently durable state and reconcile exact receipts with fresh decisions. Rehearse cutover and reversal with one writer. Handoff the scoped evidence package for #185, #187, #188 and #189.

## Issue sequence

1. [W-008](../docs/github-issues.md#w-008) Rehearse Keto PostgreSQL primary-loss recovery and revocation safety · after [W-003](../docs/github-issues.md#w-003) · [W-007](../docs/github-issues.md#w-007) · [#209](https://github.com/aRustyDev/MaPi/issues/209)
2. [W-009](../docs/github-issues.md#w-009) Rehearse the Keto grant authority switch and reconciled rollback · after [W-007](../docs/github-issues.md#w-007) · [W-008](../docs/github-issues.md#w-008) · [#210](https://github.com/aRustyDev/MaPi/issues/210)
3. [W-010](../docs/github-issues.md#w-010) Publish the Keto component release evidence and handoff · after [W-008](../docs/github-issues.md#w-008) · [W-009](../docs/github-issues.md#w-009) · [#211](https://github.com/aRustyDev/MaPi/issues/211)

## Existing work

[#130](../docs/existing-work.md#issue-130) · [#150](../docs/existing-work.md#issue-150) · [#185](../docs/existing-work.md#issue-185) · [#187](../docs/existing-work.md#issue-187) · [#188](../docs/existing-work.md#issue-188) · [#189](../docs/existing-work.md#issue-189)

## Phase plans

- [F-002 Delegated grant creation and revocation](../phase/03-production/f-002-grant-mutation.md)
- [F-004 Grant recovery and authority handoff](../phase/03-production/f-004-recovery-and-handoff.md)
- [C-003 Postgres transactions, freshness and receipts](../phase/03-production/c-003-transactions-and-receipts.md)
- [C-005 Recovery and current-authority fencing](../phase/03-production/c-005-recovery-authority.md)
- [C-006 Observability, benchmarking and release evidence](../phase/03-production/c-006-qualification.md)
