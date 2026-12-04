# Keto PoC · Reconcile the implementation evidence

[Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/14)

## Objective

Locate the active Keto candidate, freeze evidence that can be replayed, and run the upstream oracle against a synthetic graph.

## Current evidence

The upstream source revision and supporting MaPi/Hydra artifacts are pinned. The implementation ref remains open in [W-001](../docs/github-issues.md#w-001). Start [W-002](../docs/github-issues.md#w-002) independently with the existing upstream pin. [Evidence ledger](../docs/assessment.md#implementation-evidence-and-remaining-work)

The Cloudflare-native feasibility report compares the current PostgreSQL plan with a Workers and SQLite Durable Object profile. The proposed prototype would use the pinned oracle to test whether a complete project graph, receipt and grant-audit boundary can fit in one object. [Feasibility report](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/keto-cloudflare-feasibility.md)

The SQLite Durable Object PoC report records a native and local workerd comparison for nested checks and grant and revoke, including a fresh check after an acknowledged revoke and a workerd restart. The fixture uses a bounded graph snapshot adapter. Broader REST and PostgreSQL qualification remain open. [PoC report](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/keto-sqlite-do-poc.md)

The private staging report records hosted grant, revoke and redeployment smoke on the bounded SQLite candidate. [Private staging report](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/keto-private-staging.md)

## Exit gate

Record the implementation ref or an explicit evidence gap, edition, source, toolchain and Worker compatibility date. The oracle must run actual client calls for allow, deny, scoped tuple writes and an empty relationship list. Reuse the #149 feasibility report and link the #150 disposition or its current status.

## Issue sequence

1. [W-001](../docs/github-issues.md#w-001) Record the active MaPi Keto implementation baseline · can start independently · [#202](https://github.com/aRustyDev/MaPi/issues/202)
2. [W-002](../docs/github-issues.md#w-002) Capture the pinned Keto REST contract oracle. Partial native SQLite and shared adapter fixture evidence is available. PostgreSQL and generated-client coverage remain open. [PoC report](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/keto-sqlite-do-poc.md#native-contract-fixture-extension) · [#203](https://github.com/aRustyDev/MaPi/issues/203)

## Existing work

[#130](../docs/existing-work.md#issue-130) · [#146](../docs/existing-work.md#issue-146) · [#149](../docs/existing-work.md#issue-149) · [#150](../docs/existing-work.md#issue-150)

## Phase plans

- [F-001 Scoped permission checks and OPL](../phase/00-poc/f-001-permission-check.md)
- [F-003 Scoped administrator list and continuation](../phase/00-poc/f-003-administrator-list.md)
- [C-001 Pinned Go/Wasm and OPL runtime](../phase/00-poc/c-001-runtime-and-policy.md)
- [C-004 HTTP fixtures and scoped cursor validation](../phase/00-poc/c-004-wire-and-pagination.md)
- [C-006 Observability, benchmarking and release evidence](../phase/00-poc/c-006-qualification.md)
