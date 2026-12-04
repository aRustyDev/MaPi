# Kratos MVP · Qualify the hosted identity pilot

[Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/20)

## Objective

Qualify the hosted candidate, private administrative reads and, when approved by #147, external delivery and self-service recovery.

## Exit gate

The exact build and schema pass adopted browser and real-origin revocation evidence from #142 and #143, the tenant and pagination fixtures, and the hosted capacity gate. Any unapproved account journey stays out of the pilot.

## Issue sequence

1. [W-006](../docs/github-issues.md#w-006) Bind Kratos courier jobs to durable delivery state · after [W-003](../docs/github-issues.md#w-003), [W-004](../docs/github-issues.md#w-004) · [#221](https://github.com/aRustyDev/MaPi/issues/221)
2. [W-008](../docs/github-issues.md#w-008) Implement scoped identity list and detail checks for Kratos operators · after [W-003](../docs/github-issues.md#w-003), [W-005](../docs/github-issues.md#w-005) · [#223](https://github.com/aRustyDev/MaPi/issues/223)
3. [W-007](../docs/github-issues.md#w-007) Qualify one-time verification and account recovery behavior · after [W-005](../docs/github-issues.md#w-005), [W-006](../docs/github-issues.md#w-006) · [#225](https://github.com/aRustyDev/MaPi/issues/225)
4. [W-009](../docs/github-issues.md#w-009) Measure the exact hosted Kratos candidate under a bounded identity workload · after [W-005](../docs/github-issues.md#w-005), [W-008](../docs/github-issues.md#w-008) · [#227](https://github.com/aRustyDev/MaPi/issues/227)

## Existing tracking

- [#138](https://github.com/aRustyDev/mapi/issues/138) Private Workers/WASM deployment with PostgreSQL and Hyperdrive.
- [#142](https://github.com/aRustyDev/mapi/issues/142) Live Kratos session authority, grant-scoped Hydra cleanup and hosted race.
- [#143](https://github.com/aRustyDev/mapi/issues/143) Official ZITADEL login integration and hosted approved browser journeys.
- [#147](https://github.com/aRustyDev/mapi/issues/147) Kratos adoption approval and initial journey matrix.
- [#49](https://github.com/aRustyDev/mapi/issues/49) MaPi runtime and per-Worker artifact budget.

## Phase plans

- [F-001 Identity, schema and owner mapping](../phase/02-mvp/f-001-identities.md)
- [F-002 Password and browser self-service](../phase/02-mvp/f-002-password-browser.md)
- [F-003 Session validity, logout and scoped lists](../phase/02-mvp/f-003-sessions.md)
- [F-004 Verification and account recovery](../phase/02-mvp/f-004-verification-recovery.md)
- [F-005 Private operator identity inspection](../phase/02-mvp/f-005-admin-inspection.md)
- [C-001 Go/Wasm and transactional Postgres](../phase/02-mvp/c-001-runtime-persistence.md)
- [C-002 Scoped browser and session admission](../phase/02-mvp/c-002-browser-adapter.md)
- [C-003 Network authority and contract verification](../phase/02-mvp/c-003-scope-and-parity.md)
- [C-004 Durable courier and worker delivery](../phase/02-mvp/c-004-courier.md)
- [C-005 Operational evidence and upgrade qualification](../phase/02-mvp/c-005-observability.md)
- [C-006 Credential continuity, recovery and authority transfer](../phase/02-mvp/c-006-recovery-cutover.md)

## Qualification progress

- The private staging engine and ingress passed password sign-in, persistence after redeployment and rollback, and immediate revocation through cache-disabled Hyperdrive on Woven Neon. [Private staging deployment and #138 verification](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-private-staging.md)
- Both private lanes passed retained ZITADEL password sign-in, session validation, expiry, sign-out and immediate Admin revocation with distinct surviving sessions. [Hosted browser evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-synthetic-composition-local.md#hosted-session-expiry)
- W-008 passed hosted private identity detail, tied-timestamp pagination, cross-tenant and schema denial, and response projection checks in both databases. [Hosted operator evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-operator-reads.md#hosted-evidence) · [Completed #223](https://github.com/aRustyDev/MaPi/issues/223)
- Both engines serve the same runtime artifact and identity schema. The retained ZITADEL browser lifecycle passed against those exact engine pins. Both engine uploads met the size and platform startup limits. [Common private staging engine evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-private-staging.md#common-engine-build-in-private-staging)
- A short hosted workload verified stock Argon2 parameters and cleanup. The primary engine exceeded its isolate memory limit and failed the capacity preflight. [Hosted capacity preflight](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-private-staging.md#hosted-capacity-preflight)
- The scoped browser session reader passed local Chromium and stock PostgreSQL checks for `aal1` and the staging `highest_available` policy. Both hosted lanes continue to use stock WhoAmI pending exact deployment, database binding and capacity verification. [Local session reader evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-private-staging.md#local-scoped-session-reader)
- A temporary primary Woven Neon rehearsal verified the managed installer, exact column grants, denied direct reader access and cleanup. A hosted reader activation and an end-to-end replay through its Hyperdrive binding remain. [Managed Neon reader rehearsal](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-private-staging.md#managed-woven-neon-reader-rehearsal)
- The primary synthetic cookie verifier is deployed privately and passed exact version, artifact and exposure readback. The browser has yet to bind the scoped reader. [Hosted cookie verifier](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-private-staging.md#private-cookie-verifier-deployment)
- A fresh primary #138 smoke passed password login and immediate revocation with stock WhoAmI. The scoped reader prerequisite stopped before Hyperdrive creation after a role catalog check found privileges on two objects in another database. Temporary database objects were removed. [Primary smoke and reader isolation evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-private-staging.md#primary-smoke-and-reader-isolation-check)
- The hosted Hydra composition and post-commit race, sustained workload and hosted origin outage remain pilot gates. [Session integration #142](https://github.com/aRustyDev/MaPi/issues/142) · [Browser acceptance #143](https://github.com/aRustyDev/MaPi/issues/143) · [Capacity qualification #227](https://github.com/aRustyDev/MaPi/issues/227)
