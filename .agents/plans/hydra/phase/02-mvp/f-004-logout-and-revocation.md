# F-004 Logout and grant-scoped revocation in Hydra Phase 2

[Inventory row](../../FEATURES.md#f-004) · [Milestone](../../milestone/02-mvp.md)

## Delivery

Make live versus offline revocation behavior explicit and test the adjacent grant.

## Builds on

[Prior phase](../01-prototype/f-004-logout-and-revocation.md). Grant-session binding and private cleanup.

## Steps

1. Persist the selected public endpoint/method and grant matrix, approved discovery claims, explicit exclusions and observable response contracts as versioned test fixtures. Wire the current hosted RP, race and recovery evidence into a reusable release check. #133 and #134 retain ownership of qualification runs and the profile decision.

## Acceptance evidence

The [local revocation report](../../../../../docs/reports/hydra/revocation-local.md) records the candidate's opaque-token scope and limitations. The [successor report](../../../../../docs/reports/hydra/refresh-replay-local.md) records updated revocation error responses and refresh replay schedules; hosted and advertised-profile qualification remain open.

- [W-002](../../docs/github-issues.md#w-002) The release check catches synthetic route, discovery, scope, status and conformance-claim drift. Each requirement names an exact evidence case, candidate identity and owning implementation issue. Missing evidence blocks the affected claim.

The [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) specifies setup, action and expected results. Relevant uncertainty remains **Fences and cleanup after cutover, narrow revocation in OSS**.

## Tracked work and blockers

Roadmap items [W-002](../../docs/github-issues.md#w-002). Existing owners and prerequisites [#133](../../docs/existing-work.md#issue-133) · [#134](../../docs/existing-work.md#issue-134).

Direct roadmap blockers [W-001](../../docs/github-issues.md#w-001).

## Other milestones for this item

[Phase 0](../00-poc/f-004-logout-and-revocation.md) · [Phase 1](../01-prototype/f-004-logout-and-revocation.md) · [Phase 3](../03-production/f-004-logout-and-revocation.md)
