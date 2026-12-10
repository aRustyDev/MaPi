# Keto Production · Verify recovery and Keto handoff

[Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/17)

## Objective

Prove the Keto-specific recovery and authority switch in isolated staging. Produce the Keto evidence for the later MaPi application roadmap.

## Current evidence

The local stale-route and replay fixtures inform the rehearsal. The production profile, scoped primary-loss recovery, grant authority rollback and the Keto release handoff remain open. Synthetic SQLite remains the selected private-staging profile. [Evidence ledger](../docs/assessment.md#implementation-evidence-and-remaining-work) · [Wider delivery decision](../adrs/0006-wider-delivery-profile.md)

## Exit gate

Pass W-008 with the proposed production profile and its durability mechanism enabled during D3. Use an older checkpoint, witness a later revoke and grant, and make the primary unreachable before detection and local fencing. Prove closure, the terminal accepted point and old-writer exclusion independently. Restore and verify exact receipts and fresh decisions before approved reopening. Rehearse the planned one-writer cutover and reversal separately under W-009. Hand off the scoped evidence package for #185, #187, #188 and #189. [Production acceptance](../phase/03-production/spec.md#acceptance) · [Loss-before-fencing drill](../adrs/0001-acknowledged-writes-and-primary-loss.md#gate-loss-before-fencing)

## Issue sequence

1. [W-008](../docs/github-issues.md#w-008) Rehearse scoped primary-loss recovery and revocation safety for the candidate durability mechanism. Depends on [W-003](../docs/github-issues.md#w-003) and [W-007](../docs/github-issues.md#w-007). [#209](https://github.com/aRustyDev/MaPi/issues/209)
2. [W-009](../docs/github-issues.md#w-009) Rehearse the Keto grant authority switch and reconciled rollback · after [W-007](../docs/github-issues.md#w-007) · [W-008](../docs/github-issues.md#w-008) · [#210](https://github.com/aRustyDev/MaPi/issues/210)
3. [W-010](../docs/github-issues.md#w-010) Publish the Keto component release evidence and handoff · after [W-008](../docs/github-issues.md#w-008) · [W-009](../docs/github-issues.md#w-009) · [#211](https://github.com/aRustyDev/MaPi/issues/211)

## Existing work

[#130](../docs/existing-work.md#issue-130) · [#150](../docs/existing-work.md#issue-150) · [#185](../docs/existing-work.md#issue-185) · [#187](../docs/existing-work.md#issue-187) · [#188](../docs/existing-work.md#issue-188) · [#189](../docs/existing-work.md#issue-189)

## Phase plans

- [F-002 Delegated grant creation and revocation](../phase/03-production/f-002-grant-mutation.md)
- [F-004 Grant recovery and authority handoff](../phase/03-production/f-004-recovery-and-handoff.md)
- [C-003 Transactions, freshness and receipts for the candidate profile](../phase/03-production/c-003-transactions-and-receipts.md)
- [C-005 Recovery and current-authority fencing](../phase/03-production/c-005-recovery-authority.md)
- [C-006 Observability, benchmarking and release evidence](../phase/03-production/c-006-qualification.md)
