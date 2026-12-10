# Hydra · Phase 2 · Hosted bearer issuer qualification

**Open** · [Roadmap](../component/ROADMAP.md) · [Engineering plan](../component/PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/8)

## Objective

Qualify the SQLite-backed issuer with Nextgen across two isolated projects and two independent relying parties. Start by fitting the complete release bundle and integrating the live session authority. [Implementation plan and dependencies](../phase/02-mvp/sqlite-issuer.md)

## Exit gate

The fixture-free build meets the size budget. SQLite lifecycle, Nextgen session and release ordering, and hosted reliability have candidate-specific evidence. The agreed conformance profile and named independent clients pass on the same artifact. Discovery, signed access tokens, tenant bindings, key overlap, userinfo, logout and revocation match the approved contract. H16 uses isolated local fixtures and requires permanent invalidation on clear, verified by ENROLL-01–07 alongside the 17 RC1 cases. H17 requires named Stage enrollment, four mandatory-S256 RP journeys, product PKCE denials and two full Config OP discovery results. The December 5 supplemental module is superseded for RC1. Basic OP is outside this MVP claim. [Accepted decisions](../adrs/README.md#local-dispatch-and-hosted-enrollment)

| Decision | Evidence required at exit |
| --- | --- |
| **I11 placement**, when adopting a variant | File 12 ENROLL-04 results under the placement run ID. Native A and variant B each need six witnessed passes covering code exchange, refresh and canonical GET UserInfo, each in clear-first and decision-first order. Verify the final B05 and policy order, the Issuer’s T08 release count or U05 read verdict with zero authorization writes on GET, and independent caller status, headers and body. Require the remaining I11 guardrails. Missing cases or unproven order leave parity inconclusive. A clear-first credential release or subject disclosure vetoes adoption. [Placement ledger](../../../../docs/src/hydra/h18-hosted-runtime/evidence-matrix.md#i11-placement-evidence) |
| **H18 release**, for every selected signed pair | Require 97 scheduled #135 observations in the release window. Count one first discovery, 12 each of sequential discovery, JWKS and healthy refresh, then 20 mixed discovery/JWKS reads at each concurrency of 1, 2 and 4. Exclude I11 trials from counts and latency. Each healthy refresh needs an original rotation receipt, final T08 release decision and count, and independent caller evidence of a complete RC1 response. If delivery fails after release, retain both outcomes, stop the chain and reconcile the original attempt. [Release score sheet and limits](../../../../docs/src/hydra/h18-hosted-runtime/evidence-matrix.md#scored-workload) |

A deferred or inconclusive I11 leaves the independently qualified native pair eligible. An adopted variant needs all 97 release observations on its own signed pair. Close the milestone only when H17 conformance, the H18 workload limits, and incident and operator evidence pass review on identical serving versions. Link the dated MVP decision and runtime report by their original run references. [Same-pair decision](../../../../docs/src/hydra/h18-hosted-runtime/index.md#join-h17-and-decide-mvp)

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
- [C-001 Hydra Wasm runtime and provenance](../phase/02-mvp/c-001-workers-runtime-and-provenance.md)
- [C-002 Private ingress and authoritative session adapter](../phase/02-mvp/c-002-private-binding-and-session-authority.md)
- [C-003 Durable mint release, settlement and cleanup](../phase/02-mvp/c-003-token-release-fencing.md)
- [C-004 JWKS, relying-party verification and conformance](../phase/02-mvp/c-004-issuer-verification.md)

The [first hosted RP attempt](../../../../docs/reports/hydra/staging-review-local.md#first-hosted-rp-attempt-and-hold) failed during login and consent after persistent synthetic client registration. Read-only issuer inspection found a denied authorization linked to a closed grant and completed cleanup, with no stored code or token rows; investigate the denial before another hosted attempt. The app remains enabled for the synthetic cohort. Keep the actual prior-release migration check open.

An [enabled hosted authority probe](../../../../docs/reports/hydra/staging-review-local.md#enabled-hosted-session-authority-probe) observed an active real synthetic session and rejected a stale route, with matching provider preflight and postflight and successful logout. It did not reproduce the earlier issuer authorization denial; hosted token and lifecycle cases and the prior-release migration remain open.

The [second hosted RP attempt](../../../../docs/reports/hydra/staging-review-local.md#second-hosted-rp-attempt-and-open-grant) reached an S256 token response but failed ID-token verification and left one open synthetic grant. Its receipt states are terminal; verify a scoped cleanup and investigate the verification failure before further issuance. The actual prior-release migration remains open.

A [one-session staging recovery proposal](../../../../docs/reports/hydra/staging-review-local.md#proposed-one-session-staging-recovery-for-review) binds the open grant to the protected client intent and has a local workerd isolation and cleanup rehearsal. It would bypass the ordinary app cookie/CSRF boundary, does not delete the Nextgen session, and requires a separate candidate- and target-specific reviewer decision before a hosted close. Keep the prior-release migration check open.
