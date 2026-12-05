# Keto MVP · Qualify delegated Admin on hosted Keto

[Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/16)

## Objective

Qualify createGrant, deleteGrant and listProjectAdmins against the hosted private service and the MaPi project owner. Keep existing integration work in its issue.

## Current evidence

The local MaPi harnesses cover ownership reconciliation and scoped user reads. Hosted checks through MaPi’s authenticated Admin routes and real commit path remain open in [#148](https://github.com/aRustyDev/MaPi/issues/148). [Evidence ledger](../docs/assessment.md#implementation-evidence-and-remaining-work)

SQLite Durable Objects are selected for private staging. The indexed candidate is deployed and passed the nested check, grant, revoke, and first fresh deny sequence against the pre-upgrade graph. [Private staging evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/keto-private-staging.md#in-place-indexed-upgrade)

The private Admin fixture exercised synthetic grant create/delete, scoped list and revision behavior, receipt replay, and the held-write race against an acknowledged revoke. Both receipts and the race proof survived redeployment. [Hosted synthetic Admin results](../../../../../docs/src/reports/keto-private-staging.md#hosted-synthetic-admin)

The 30-minute hosted component soak recorded 372 first post-revoke denials with zero stale allows. The candidate missed the planned check rate and latency targets. Product Admin load and memory qualification remain open. [Soak measurements](../../../../../docs/src/reports/keto-private-staging.md#hosted-indexed-component-qualification) · [Latency follow-up #291](https://github.com/aRustyDev/MaPi/issues/291)

## Exit gate

**Private-staging MVP remains open.** Scoped A3 owner authority and the ordinary restoration smoke passed on the reviewed `497b933` release window. B3 immediate replay passed with missing authoritative receipt and restart evidence. C3 passed on `7cc2539` with exact overlap, authorized empty, isolated dependency failure and typed restart after graph and policy changes. The ordinary smoke passed after staging restoration. The integrated functional gate on one assembled deployment and capacity qualification remain pending. [C3 hosted qualification](../../../../../docs/src/reports/keto-c3-7cc2539.md) [Integrated evidence](../../../../../docs/src/reports/keto-integrated-admin-497b933.md) · [D3 closeout](../../../../../docs/src/reports/keto-d3-497b933.md)

Pass the two-tenant, two-project hosted matrix, including empty lists, ambiguous replay, a held commit racing acknowledged revoke, one product audit per committed mutation, and redacted capacity evidence. Verify #148 and the project-owner gate in #67 for the exact candidate.

## Issue sequence

1. [W-005](../docs/github-issues.md#w-005) Resolve ambiguous delegated-grant writes with scoped receipts · after [W-003](../docs/github-issues.md#w-003) · [W-004](../docs/github-issues.md#w-004) · [#206](https://github.com/aRustyDev/MaPi/issues/206)
2. [W-006](../docs/github-issues.md#w-006) Verify scoped Admin list completeness, empties, and continuation · after [W-003](../docs/github-issues.md#w-003) · [W-004](../docs/github-issues.md#w-004) · [#207](https://github.com/aRustyDev/MaPi/issues/207)
3. [W-007](../docs/github-issues.md#w-007) Measure hosted Keto isolation, contention, and telemetry · after [W-005](../docs/github-issues.md#w-005) · [W-006](../docs/github-issues.md#w-006) · [#208](https://github.com/aRustyDev/MaPi/issues/208)

## Existing work

[#67](../docs/existing-work.md#issue-67) · [#72](../docs/existing-work.md#issue-72) · [#128](../docs/existing-work.md#issue-128) · [#129](../docs/existing-work.md#issue-129) · [#130](../docs/existing-work.md#issue-130) · [#148](../docs/existing-work.md#issue-148)

## Phase plans

- [F-001 Scoped permission checks and OPL](../phase/02-mvp/f-001-permission-check.md)
- [F-002 Delegated grant creation and revocation](../phase/02-mvp/f-002-grant-mutation.md)
- [F-003 Scoped administrator list and continuation](../phase/02-mvp/f-003-administrator-list.md)
- [C-001 Pinned Go/Wasm and OPL runtime](../phase/02-mvp/c-001-runtime-and-policy.md)
- [C-002 Private tenant and project permission adapter](../phase/02-mvp/c-002-private-permission-adapter.md)
- [C-003 Postgres transactions, freshness and receipts](../phase/02-mvp/c-003-transactions-and-receipts.md)
- [C-004 HTTP fixtures and scoped cursor validation](../phase/02-mvp/c-004-wire-and-pagination.md)
- [C-005 Recovery and current-authority fencing](../phase/02-mvp/c-005-recovery-authority.md)
- [C-006 Observability, benchmarking and release evidence](../phase/02-mvp/c-006-qualification.md)
