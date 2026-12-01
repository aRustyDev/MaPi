# Hydra · Phase 1 · Private issuer integration

**Underway** · [Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/7)

## Objective

Integrate the private Hydra Worker, request-scoped PostgreSQL bridge, Nextgen session authority and Durable Object release fence. Make the exact build verifiable by CI.

## Exit gate

Link the reviewed implementation and one pinned candidate to transaction affinity, denied runtime DDL, a hosted login and consent journey, strict rotation, and an unavailable-authority run. CI rejects evidence for different artifacts.

## Issue sequence

1. [#132](../docs/existing-work.md#issue-132) Integrate Hydra Wasm with hosted Postgres and Nextgen sessions
2. [#163](../docs/existing-work.md#issue-163) Reconcile the issue’s acceptance criteria with the evidence
3. [#164](../docs/existing-work.md#issue-164) Complete operational and security qualification
4. [#133](../docs/existing-work.md#issue-133) Qualify Hydra refresh rotation and session revocation
5. [W-001](../docs/github-issues.md#w-001) Gate Hydra release evidence on exact artifact identity · existing gates [#132](../docs/existing-work.md#issue-132) · [#163](../docs/existing-work.md#issue-163) · [#164](../docs/existing-work.md#issue-164) · [#190](https://github.com/aRustyDev/MaPi/issues/190)

Build provenance work can run alongside the existing integration evidence reconciliation.

## Phase plans

- [F-001 Authorization, Nextgen login and consent](../phase/01-prototype/f-001-authorization-and-consent.md)
- [F-002 Authorization-code and refresh grants](../phase/01-prototype/f-002-code-and-refresh.md)
- [F-004 Logout and grant-scoped revocation](../phase/01-prototype/f-004-logout-and-revocation.md)
- [C-001 Hydra Wasm and hosted PostgreSQL](../phase/01-prototype/c-001-workers-runtime-and-provenance.md)
- [C-002 Private ingress and authoritative session adapter](../phase/01-prototype/c-002-private-binding-and-session-authority.md)
- [C-003 Durable mint release, settlement and cleanup](../phase/01-prototype/c-003-token-release-fencing.md)
