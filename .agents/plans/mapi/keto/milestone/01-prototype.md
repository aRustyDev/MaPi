# Keto Prototype · Prove policy and transaction parity

[Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/15)

## Objective

Compare the pinned Go policy evaluator and selected OPL with the local candidate. Exercise the selected SQLite Durable Object owner across transaction, timeout and cancellation boundaries. The recorded storage decision maps the PostgreSQL plan to the SQLite gate and preserves the alternate PostgreSQL profile. [Private staging storage decision](https://github.com/aRustyDev/MaPi/blob/main/docs/src/decisions/keto-private-staging.md)

## Current evidence

The SQLite profile has local evidence for atomic tuple writes, mixed rollback, receipt replay after workerd restart, pre-dispatch cancellation, and immediate denial after revoke. The hosted indexed soak covered 372 first post-revoke checks and adjacent-scope traffic. [SQLite qualification evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/keto-prototype-qualification.md) · [Hosted run](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/keto-private-staging.md#hosted-indexed-component-qualification)

The pinned native oracle and scoped candidate agreed on tested direct and nested cases, union, intersection, and representative cycles. Policy replacement changed the expected decision after restart with the same persisted graph. Unsupported mappings, malformed policy, unavailable storage and exhausted read budgets produce unavailable. [Retained-graph comparison](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/keto-scoped-local.md#policy-bundle-replacement-on-a-retained-graph)

The private hosted qualification binding also matched native SQLite for the pinned nested relationship and empty adjacent scopes. A conflicting scope denied. The unsupported mapping and injected read fault stopped authorization. [Hosted scoped oracle comparison](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/keto-prototype-qualification.md#hosted-scoped-oracle-comparison)

## Exit gate

**Verified for the selected private SQLite profile.** W-003 verified mixed rollback, receipt replay after restart and caller disconnect, scope separation, pre-dispatch cancellation, a real deadline with a held decision, and hosted reads immediately after revoke. W-004 verified pinned native/scoped OPL decisions and policy bundle replacement on retained state. [Qualification results](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/keto-prototype-qualification.md) · [Deadline and disconnect fixture](https://github.com/aRustyDev/MaPi/pull/344)

The candidate report records the tested private routes and policy cases. Hosted disconnect-signal propagation remains a [hardening follow-up](https://github.com/aRustyDev/MaPi/issues/346). Hosted product Admin qualification continues in [#148](https://github.com/aRustyDev/MaPi/issues/148).

## Issue sequence

1. [W-003](../docs/github-issues.md#w-003) Verify Keto SQLite transaction and freshness boundaries in the selected profile · after [W-001](../docs/github-issues.md#w-001) · [W-002](../docs/github-issues.md#w-002) · [#204](https://github.com/aRustyDev/MaPi/issues/204)
2. [W-004](../docs/github-issues.md#w-004) Qualify scoped OPL evaluation against the upstream graph oracle · after [W-001](../docs/github-issues.md#w-001) · [W-002](../docs/github-issues.md#w-002) · [#205](https://github.com/aRustyDev/MaPi/issues/205)

## Existing work

[#140](../docs/existing-work.md#issue-140) · [#146](../docs/existing-work.md#issue-146)

## Phase plans

- [F-001 Scoped permission checks and OPL](../phase/01-prototype/f-001-permission-check.md)
- [F-002 Delegated grant creation and revocation](../phase/01-prototype/f-002-grant-mutation.md)
- [C-001 Pinned Go/Wasm and OPL runtime](../phase/01-prototype/c-001-runtime-and-policy.md)
- [C-002 Private tenant and project permission adapter](../phase/01-prototype/c-002-private-permission-adapter.md)
- [C-003 SQLite transactions, freshness and receipts](../phase/01-prototype/c-003-transactions-and-receipts.md)
