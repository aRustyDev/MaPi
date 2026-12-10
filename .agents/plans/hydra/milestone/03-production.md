# Hydra · Phase 3 · Recovery and issuer release handoff

**Open** · [Roadmap](../component/ROADMAP.md) · [Engineering plan](../component/PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/9)

## Objective

Prove isolated recovery and compatible staging rollback, run the key-compromise gate, and deliver the Hydra-specific release decision for the assembled MaPi roadmap.

## Exit gate

Close the issuer-only handoff on demonstrated incident behavior, measured capacity, verified independent recovery and rollback, eligible RP cohort, and explicit promotion authority. An incomplete gate keeps production promotion and reopening closed.

## Issue sequence

1. [#135](../docs/existing-work.md#issue-135) Qualify hosted performance and rehearse Hydra cutover and rollback
2. [#164](../docs/existing-work.md#issue-164) Complete operational and security qualification
3. [#165](../docs/existing-work.md#issue-165) Establish the separate independent authority
4. [#166](../docs/existing-work.md#issue-166) Prepare inventory and control bootstrap while the independent authority is arranged
5. [#167](../docs/existing-work.md#issue-167) Bootstrap real inventories and controls
6. [#168](../docs/existing-work.md#issue-168) Rehearse recovery in staging while the independent authority is arranged
7. [#170](../docs/existing-work.md#issue-170) Verify production recovery end to end
8. [#128](../docs/existing-work.md#issue-128) Port Hydra to Cloudflare Workers and Wasm for the bearer issuer
9. [W-003](../docs/github-issues.md#w-003) Gate Hydra emergency signing-key retirement with verifier evidence · existing gates [#134](../docs/existing-work.md#issue-134) · [#135](../docs/existing-work.md#issue-135) · [#164](../docs/existing-work.md#issue-164) · [#192](https://github.com/aRustyDev/MaPi/issues/192)
10. [W-004](../docs/github-issues.md#w-004) Publish the Hydra-only production promotion and rollback handoff · existing gates [#128](../docs/existing-work.md#issue-128) · [#135](../docs/existing-work.md#issue-135) · [#161](../docs/existing-work.md#issue-161) · [#162](../docs/existing-work.md#issue-162) · [#164](../docs/existing-work.md#issue-164) · [#165](../docs/existing-work.md#issue-165) · [#167](../docs/existing-work.md#issue-167) · [#168](../docs/existing-work.md#issue-168) · [#170](../docs/existing-work.md#issue-170) · [#189](../docs/existing-work.md#issue-189) · [#193](https://github.com/aRustyDev/MaPi/issues/193)

Custody/bootstrap and synthetic rehearsal can proceed independently of key incident qualification. Production promotion follows the independent rehearsal, not the synthetic control.

## Phase plans

- [F-003 Discovery, claims, userinfo and signing keys](../phase/03-production/f-003-issuer-keys-and-discovery.md)
- [F-004 Logout and grant-scoped revocation](../phase/03-production/f-004-logout-and-revocation.md)
- [F-005 Project isolation and private OAuth client state](../phase/03-production/f-005-project-client-boundaries.md)
- [C-001 Hydra Wasm runtime and provenance](../phase/03-production/c-001-workers-runtime-and-provenance.md)
- [C-004 JWKS, relying-party verification and conformance](../phase/03-production/c-004-issuer-verification.md)
- [C-005 Independent recovery, telemetry and release handoff](../phase/03-production/c-005-recovery-authorities-and-handoff.md)
