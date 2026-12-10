# Keto Prototype · Prove policy and transaction parity

[Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/15)

## Objective

Compare the pinned Go policy evaluator and selected OPL with the local candidate. For the selected SQLite profile, exercise the owning object's scoped transaction, timeout and cancellation boundaries. [Private-profile gate mapping](../../../../docs/src/adrs/keto/private-staging.md#prototype-gate-mapping)

## Current evidence

The native MaPi resolver supplies comparison behavior for permission checks. The Hydra host tests inform the alternate PostgreSQL transaction and cancellation fixtures. Track the indexed SQLite and split-owner evidence on their respective candidates. [Evidence ledger](../docs/assessment.md#implementation-evidence-and-remaining-work) · [Phase evidence](../../../../docs/reports/keto/phase-roadmap-review.md)

## Exit gate

Pass the versioned differential matrix, owner transaction rollback, scoped receipt replay and fresh-revoke cases on the selected SQLite candidate. No timeout, stale state or policy parse error may yield an allow. Record private route mounts, unsupported clauses and current candidate status. For the alternate PostgreSQL profile, qualify connection ownership and pool cleanup as well. [Prototype execution plan](../phase/01-prototype/plan.md)

## Issue sequence

1. [W-003](../docs/github-issues.md#w-003) Verify scoped transactions and freshness on the selected SQLite owner. PostgreSQL bridge and pool criteria belong to the alternate profile tracked by the same issue. Depends on [W-001](../docs/github-issues.md#w-001) and [W-002](../docs/github-issues.md#w-002). [#204](https://github.com/aRustyDev/MaPi/issues/204)
2. [W-004](../docs/github-issues.md#w-004) Qualify scoped OPL evaluation against the upstream graph oracle · after [W-001](../docs/github-issues.md#w-001) · [W-002](../docs/github-issues.md#w-002) · [#205](https://github.com/aRustyDev/MaPi/issues/205)

## Existing work

[#140](../docs/existing-work.md#issue-140) · [#146](../docs/existing-work.md#issue-146)

## Phase plans

- [F-001 Scoped permission checks and OPL](../phase/01-prototype/f-001-permission-check.md)
- [F-002 Delegated grant creation and revocation](../phase/01-prototype/f-002-grant-mutation.md)
- [C-001 Pinned Go/Wasm and OPL runtime](../phase/01-prototype/c-001-runtime-and-policy.md)
- [C-002 Private tenant and project permission adapter](../phase/01-prototype/c-002-private-permission-adapter.md)
- [C-003 Owner transactions, freshness and receipts](../phase/01-prototype/c-003-transactions-and-receipts.md)
