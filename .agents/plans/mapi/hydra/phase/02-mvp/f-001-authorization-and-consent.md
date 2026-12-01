# F-001 Authorization, Nextgen login and consent in Hydra Phase 2

[Inventory row](../../FEATURES.md#f-001) · [Milestone](../../milestone/02-mvp.md)

## Delivery

Freeze browser routes, consent choices and the privately bound challenge contract in the approved issuer profile.

## Builds on

[Prior phase](../../phase/01-prototype/f-001-authorization-and-consent.md). Hosted spike and owned session adapter.

## Steps

1. Persist the selected public endpoint/method and grant matrix, approved discovery claims, explicit exclusions and observable response contracts as versioned test fixtures. Wire the current hosted RP, race and recovery evidence into a reusable release check. #133 and #134 retain ownership of qualification runs and the profile decision.

## Acceptance evidence

- [W-002](../../docs/github-issues.md#w-002) The release check catches synthetic route, discovery, scope, status and conformance-claim drift. Each requirement names an exact evidence case, candidate identity and owning implementation issue. Missing evidence blocks the affected claim.

The [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) specifies setup, action and expected results. Relevant uncertainty remains **Final deny/malformed behavior and canonical aliases**.

## Tracked work and blockers

Roadmap items [W-002](../../docs/github-issues.md#w-002). Existing owners and prerequisites [#134](../../docs/existing-work.md#issue-134).

Direct roadmap blockers [W-001](../../docs/github-issues.md#w-001).

## Other milestones for this item

[Phase 0](../../phase/00-poc/f-001-authorization-and-consent.md) · [Phase 1](../../phase/01-prototype/f-001-authorization-and-consent.md)
