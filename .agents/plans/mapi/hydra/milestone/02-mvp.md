# Hydra · Phase 2 · Hosted bearer issuer qualification

**Open** · [Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/8)

## Objective

Qualify the exact browser bearer profile across two isolated projects and two independent relying parties. Record the advertised and intentionally absent features.

## Exit gate

The agreed conformance profile and named independent clients pass on the same candidate. Discovery, access-token strategy, tenant bindings, key overlap, userinfo, logout and revocation match the approved contract. Resolve or explicitly block Basic OP claims.

## Issue sequence

1. [#133](../docs/existing-work.md#issue-133) Qualify Hydra refresh rotation and session revocation
2. [#134](../docs/existing-work.md#issue-134) Qualify the Hydra bearer issuer and OIDC profile
3. [#161](../docs/existing-work.md#issue-161) Resolve the intermittent staging failures
4. [#162](../docs/existing-work.md#issue-162) Capture and investigate the memory failure
5. [W-002](../docs/github-issues.md#w-002) Make Hydra issuer compatibility a versioned release contract · existing gates [#133](../docs/existing-work.md#issue-133) · [#134](../docs/existing-work.md#issue-134) · [#163](../docs/existing-work.md#issue-163) · [#191](https://github.com/aRustyDev/MaPi/issues/191)

Reliability investigation and profile qualification can run in parallel. Unresolved risk needs an explicit release disposition.

## Phase plans

- [F-001 Authorization, Nextgen login and consent](../phase/02-mvp/f-001-authorization-and-consent.md)
- [F-002 Authorization-code and refresh grants](../phase/02-mvp/f-002-code-and-refresh.md)
- [F-003 Discovery, claims, userinfo and signing keys](../phase/02-mvp/f-003-issuer-keys-and-discovery.md)
- [F-004 Logout and grant-scoped revocation](../phase/02-mvp/f-004-logout-and-revocation.md)
- [F-005 Project isolation and private OAuth client state](../phase/02-mvp/f-005-project-client-boundaries.md)
- [C-001 Hydra Wasm and hosted PostgreSQL](../phase/02-mvp/c-001-workers-runtime-and-provenance.md)
- [C-002 Private ingress and authoritative session adapter](../phase/02-mvp/c-002-private-binding-and-session-authority.md)
- [C-003 Durable mint release, settlement and cleanup](../phase/02-mvp/c-003-token-release-fencing.md)
- [C-004 JWKS, relying-party verification and conformance](../phase/02-mvp/c-004-issuer-verification.md)
