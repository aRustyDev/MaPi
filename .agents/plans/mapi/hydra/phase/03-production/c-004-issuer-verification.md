# C-004 JWKS, relying-party verification and conformance in Hydra Phase 3

[Inventory row](../../CAPABILITIES.md#c-004) · [Milestone](../../milestone/03-production.md)

## Delivery

Deliver enrolled-verifier incident evidence and explicit promotion/hold thresholds.

## Builds on

[Prior phase](../../phase/02-mvp/c-004-issuer-verification.md). Profile decision and independent RP fixtures.

## Steps

1. Qualify a Hydra-specific emergency incident procedure across its signer, published JWKS and enrolled verifiers. Separate planned key overlap from emergency retirement. Agree the online enforcement and offline exposure window per enrolled RP. #134 keeps ordinary OIDC rollover qualification and legacy #45 remains historical.
2. Create a versioned Hydra component release packet for the later MaPi app roadmap. Record the precise candidate and RP cohort, issuer and writer authority transitions, applicable recovery objectives and receipt classes, staging rollback proof, actionable health thresholds, unresolved-risk dispositions, owners and the separate promotion authorization gate. Link existing test results rather than repeating those executions.

## Acceptance evidence

- [W-003](../../docs/github-issues.md#w-003) On a disposable two-project issuer, demonstrate a deliberate key hold and replacement. New tokens use the approved key. Enrolled online verifiers reject the retired key within the declared budget, and an isolated offline verifier demonstrates and records its maximum cache/token exposure. The second project remains usable.
- [W-004](../../docs/github-issues.md#w-004) A review packet names one issuance authority at each step, rejects mixed evidence and unavailable or stale authorities, and identifies the conditions for holding, rolling back, or seeking authorization for promotion. The component readiness signal can be consumed by assembled release issue #189. The issue delivers the handoff and decision record.

The [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) specifies setup, action and expected results. Relevant uncertainty remains **Offline cache window and key-compromise control**.

## Tracked work and blockers

Roadmap items [W-003](../../docs/github-issues.md#w-003) · [W-004](../../docs/github-issues.md#w-004). Existing owners and prerequisites [#135](../../docs/existing-work.md#issue-135) · [#164](../../docs/existing-work.md#issue-164).

Direct roadmap blockers [W-001](../../docs/github-issues.md#w-001) · [W-002](../../docs/github-issues.md#w-002) · [W-003](../../docs/github-issues.md#w-003).

## Other milestones for this item

[Phase 2](../../phase/02-mvp/c-004-issuer-verification.md)
