# F-004 Logout and grant-scoped revocation in Hydra Phase 3

[Inventory row](../../FEATURES.md#f-004) · [Milestone](../../milestone/03-production.md)

## Delivery

Carry logout and grant invalidation guarantees into rollback, primary loss and reopening decisions.

## Builds on

[Prior phase](../../phase/02-mvp/f-004-logout-and-revocation.md). Grant-session binding and private cleanup.

## Steps

1. Create a versioned Hydra component release packet for the later MaPi app roadmap. Record the precise candidate and RP cohort, issuer and writer authority transitions, applicable recovery objectives and receipt classes, staging rollback proof, actionable health thresholds, unresolved-risk dispositions, owners and the separate promotion authorization gate. Link existing test results rather than repeating those executions.

## Acceptance evidence

- [W-004](../../docs/github-issues.md#w-004) A review packet names one issuance authority at each step, rejects mixed evidence and unavailable or stale authorities, and identifies the conditions for holding, rolling back, or seeking authorization for promotion. The component readiness signal can be consumed by assembled release issue #189. The issue delivers the handoff and decision record.

The [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) specifies setup, action and expected results. Relevant uncertainty remains **Fences and cleanup after cutover, narrow revocation in OSS**.

## Tracked work and blockers

Roadmap items [W-004](../../docs/github-issues.md#w-004). Existing owners and prerequisites [#135](../../docs/existing-work.md#issue-135) · [#168](../../docs/existing-work.md#issue-168) · [#170](../../docs/existing-work.md#issue-170).

Direct roadmap blockers [W-001](../../docs/github-issues.md#w-001) · [W-002](../../docs/github-issues.md#w-002) · [W-003](../../docs/github-issues.md#w-003).

## Other milestones for this item

[Phase 0](../../phase/00-poc/f-004-logout-and-revocation.md) · [Phase 1](../../phase/01-prototype/f-004-logout-and-revocation.md) · [Phase 2](../../phase/02-mvp/f-004-logout-and-revocation.md)
