# Keto Prototype · Prove policy and transaction parity

[Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/15)

## Objective

Compare the pinned Go policy evaluator and selected OPL with the local candidate. Exercise the selected SQLite Durable Object owner across transaction, timeout and cancellation boundaries. The recorded storage decision maps the PostgreSQL plan to the SQLite gate and preserves the alternate PostgreSQL profile. [Private staging storage decision](../../../../../docs/src/decisions/keto-private-staging.md)

## Current evidence

The Hydra host tests supply a precedent for Postgres transaction and cancellation fixtures. The native MaPi resolver supplies comparison behavior for permission checks. Run both prototype gates against the exact Keto candidate after provenance and oracle capture. [Evidence ledger](../docs/assessment.md#implementation-evidence-and-remaining-work)

The indexed SQLite candidate has local scoped and immutable policy-variant evidence for W-004. Hosted PostgreSQL and policy activation on a persistent candidate remain open. [Scoped oracle evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/keto-sqlite-do-poc.md#scoped-opl-and-policy-variants)

## Exit gate

Pass the versioned differential matrix, graph ownership, rollback and ambiguous outcome cases for the selected SQLite owner. No timeout, stale cached state or policy parse error may yield an allow. Record private route mounts, unsupported clauses and current candidate status.

## Issue sequence

1. [W-003](../docs/github-issues.md#w-003) Verify Keto Postgres transaction and freshness boundaries · after [W-001](../docs/github-issues.md#w-001) · [W-002](../docs/github-issues.md#w-002) · [#204](https://github.com/aRustyDev/MaPi/issues/204)
2. [W-004](../docs/github-issues.md#w-004) Qualify scoped OPL evaluation against the upstream graph oracle · after [W-001](../docs/github-issues.md#w-001) · [W-002](../docs/github-issues.md#w-002) · [#205](https://github.com/aRustyDev/MaPi/issues/205)

## Existing work

[#140](../docs/existing-work.md#issue-140) · [#146](../docs/existing-work.md#issue-146)

## Phase plans

- [F-001 Scoped permission checks and OPL](../phase/01-prototype/f-001-permission-check.md)
- [F-002 Delegated grant creation and revocation](../phase/01-prototype/f-002-grant-mutation.md)
- [C-001 Pinned Go/Wasm and OPL runtime](../phase/01-prototype/c-001-runtime-and-policy.md)
- [C-002 Private tenant and project permission adapter](../phase/01-prototype/c-002-private-permission-adapter.md)
- [C-003 Postgres transactions, freshness and receipts](../phase/01-prototype/c-003-transactions-and-receipts.md)
